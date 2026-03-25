import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const UDDOKTAPAY_API_KEY = Deno.env.get('UDDOKTAPAY_API_KEY')
    if (!UDDOKTAPAY_API_KEY) {
      throw new Error('UDDOKTAPAY_API_KEY is not configured')
    }

    const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
    const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!
    const SITE_URL = Deno.env.get('SITE_URL') || 'https://onlinetextileschool.com'

    const authHeader = req.headers.get('Authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    })

    const token = authHeader.replace('Bearer ', '')
    const { data: claims, error: authError } = await supabase.auth.getClaims(token)
    if (authError || !claims?.claims) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }

    const userId = claims.claims.sub as string
    const url = new URL(req.url)
    const action = url.searchParams.get('action') || 'init'

    if (action === 'init') {
      const body = await req.json()
      const { orderId, amount, customerName, customerEmail, customerPhone, metadata } = body

      // Initialize Uddoktapay payment
      const paymentRes = await fetch('https://sandbox.uddoktapay.com/api/checkout-v2', {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
          'RT-UDDOKTAPAY-API-KEY': UDDOKTAPAY_API_KEY,
        },
        body: JSON.stringify({
          full_name: customerName,
          email: customerEmail,
          amount: amount.toString(),
          metadata: { order_id: orderId, user_id: userId, ...metadata },
          redirect_url: `${SITE_URL}/payment/success`,
          cancel_url: `${SITE_URL}/payment/cancel`,
          webhook_url: `${SUPABASE_URL}/functions/v1/process-payment?action=webhook`,
        }),
      })

      const paymentData = await paymentRes.json()

      if (!paymentRes.ok) {
        throw new Error(`Uddoktapay API error: ${JSON.stringify(paymentData)}`)
      }

      return new Response(JSON.stringify({ payment_url: paymentData.payment_url, invoice_id: paymentData.invoice_id }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    if (action === 'verify') {
      const { invoice_id } = await req.json()

      const verifyRes = await fetch('https://sandbox.uddoktapay.com/api/verify-payment', {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
          'RT-UDDOKTAPAY-API-KEY': UDDOKTAPAY_API_KEY,
        },
        body: JSON.stringify({ invoice_id }),
      })

      const verifyData = await verifyRes.json()

      if (verifyData.status === 'COMPLETED') {
        const serviceSupabase = createClient(SUPABASE_URL, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
        const orderId = verifyData.metadata?.order_id

        if (orderId) {
          await serviceSupabase.from('orders').update({
            status: 'completed',
            payment_method: verifyData.payment_method || 'uddoktapay',
            payment_reference: verifyData.invoice_id,
          }).eq('id', orderId)

          await serviceSupabase.from('invoices').update({
            payment_status: 'paid',
            payment_method: verifyData.payment_method || 'uddoktapay',
            paid_at: new Date().toISOString(),
          }).eq('order_id', orderId)

          // Create enrollments for courses
          const { data: orderItems } = await serviceSupabase.from('order_items').select('*').eq('order_id', orderId)
          if (orderItems) {
            for (const item of orderItems) {
              if (item.item_type === 'course') {
                await serviceSupabase.from('enrollments').upsert({
                  user_id: verifyData.metadata?.user_id || userId,
                  course_id: item.item_id,
                  payment_id: orderId,
                }, { onConflict: 'user_id,course_id' }).select()

                // Auto-credit instructor revenue share
                const { data: course } = await serviceSupabase
                  .from('courses')
                  .select('instructor_id, revenue_share_pct')
                  .eq('id', item.item_id)
                  .single()

                if (course?.instructor_id) {
                  // Get global share fallback
                  let sharePct = Number(course.revenue_share_pct ?? 70)
                  if (!course.revenue_share_pct) {
                    const { data: globalSetting } = await serviceSupabase
                      .from('site_settings')
                      .select('value')
                      .eq('key', 'global_instructor_share')
                      .single()
                    if (globalSetting?.value) {
                      sharePct = Number(globalSetting.value)
                    }
                  }

                  const instructorAmount = (Number(item.price) * sharePct) / 100
                  if (instructorAmount > 0) {
                    await serviceSupabase.rpc('credit_wallet', {
                      _user_id: course.instructor_id,
                      _amount: instructorAmount,
                      _description: `Revenue from order ${orderId.slice(0, 8)}`,
                      _reference_id: orderId,
                    })
                  }
                }
              }
            }
          }
        }
      }

      return new Response(JSON.stringify(verifyData), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    return new Response(JSON.stringify({ error: 'Invalid action' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    console.error('Payment error:', message)
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
