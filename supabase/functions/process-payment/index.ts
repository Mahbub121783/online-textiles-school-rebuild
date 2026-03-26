import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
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

    // Determine action from URL query params or request body
    const url = new URL(req.url)
    let action = url.searchParams.get('action') || ''
    let body: any = {}

    // Parse body for POST requests
    if (req.method === 'POST') {
      try {
        body = await req.json()
      } catch {
        body = {}
      }
    }

    // Allow action from body to override empty query param
    if (!action && body.action) {
      action = body.action
    }
    if (!action) action = 'init'

    // Webhook endpoint does NOT require auth (called by payment provider)
    if (action === 'webhook') {
      const serviceSupabase = createClient(SUPABASE_URL, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
      // Process webhook payload from UddoktaPay
      const invoiceId = body.invoice_id
      if (!invoiceId) {
        return new Response(JSON.stringify({ error: 'Missing invoice_id' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }

      // Verify with UddoktaPay
      const verifyRes = await fetch('https://sandbox.uddoktapay.com/api/verify-payment', {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
          'RT-UDDOKTAPAY-API-KEY': UDDOKTAPAY_API_KEY,
        },
        body: JSON.stringify({ invoice_id: invoiceId }),
      })
      const verifyData = await verifyRes.json()

      if (verifyData.status === 'COMPLETED') {
        await fulfillOrder(serviceSupabase, verifyData, verifyData.metadata?.user_id)
      }

      return new Response(JSON.stringify({ received: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // All other actions require authentication
    const authHeader = req.headers.get('Authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    })

    const { data: { user: authUser }, error: authError } = await supabase.auth.getUser()
    if (authError || !authUser) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const userId = authUser.id

    if (action === 'init') {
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
      const invoiceId = body.invoice_id

      const verifyRes = await fetch('https://sandbox.uddoktapay.com/api/verify-payment', {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
          'RT-UDDOKTAPAY-API-KEY': UDDOKTAPAY_API_KEY,
        },
        body: JSON.stringify({ invoice_id: invoiceId }),
      })

      const verifyData = await verifyRes.json()

      if (verifyData.status === 'COMPLETED') {
        await fulfillOrder(
          createClient(SUPABASE_URL, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!),
          verifyData,
          userId
        )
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

// Shared fulfillment logic for both verify and webhook
async function fulfillOrder(serviceSupabase: any, verifyData: any, fallbackUserId: string) {
  const orderId = verifyData.metadata?.order_id
  if (!orderId) return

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
          user_id: verifyData.metadata?.user_id || fallbackUserId,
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
