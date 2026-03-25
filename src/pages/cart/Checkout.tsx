import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useCartStore } from '@/stores/cartStore';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { BD_DISTRICTS } from '@/lib/constants';
import { toast } from 'sonner';
import UtilityBar from '@/components/layout/UtilityBar';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import BottomNav from '@/components/layout/BottomNav';
import { Tag, CreditCard, Smartphone, Loader2, Wallet } from 'lucide-react';
import { useWallet } from '@/hooks/useEnrollments';

const Checkout = () => {
  const { items, getTotal, clearCart } = useCartStore();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ fullName: '', email: '', phone: '', district: '' });
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<any>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('uddoktapay');
  const [submitting, setSubmitting] = useState(false);

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col">
        <UtilityBar /><Header />
        <main className="flex-1 flex items-center justify-center pb-14 lg:pb-0">
          <div className="text-center py-16 max-w-md mx-auto px-4">
            <h2 className="font-heading text-2xl font-bold mb-4">Please sign in to checkout</h2>
            <p className="text-muted-foreground mb-6">You need to be logged in to complete your purchase.</p>
            <Button className="bg-accent hover:bg-accent-hover text-accent-foreground" onClick={() => navigate(`/auth/login?redirect=/checkout`)}>
              Sign In to Continue
            </Button>
          </div>
        </main>
        <Footer /><BottomNav />
      </div>
    );
  }

  const { data: walletData } = useWallet();
  const walletBalance = Number(walletData?.balance ?? 0);
  const subtotal = getTotal();
  const discountAmount = appliedCoupon
    ? appliedCoupon.discount_type === 'percentage'
      ? Math.min(subtotal * (appliedCoupon.discount_value / 100), appliedCoupon.max_discount_amount || Infinity)
      : Math.min(appliedCoupon.discount_value, subtotal)
    : 0;
  const total = Math.max(subtotal - discountAmount, 0);

  const applyCoupon = async () => {
    if (!couponCode.trim()) return;
    setCouponLoading(true);
    try {
      const { data, error } = await supabase
        .from('coupons' as any)
        .select('*')
        .eq('code', couponCode.toUpperCase())
        .eq('is_active', true)
        .single();

      if (error || !data) {
        toast.error('Invalid or expired coupon code');
        setAppliedCoupon(null);
        setCouponLoading(false);
        return;
      }

      const coupon = data as any;
      if (coupon.valid_until && new Date(coupon.valid_until) < new Date()) {
        toast.error('This coupon has expired');
        setCouponLoading(false);
        return;
      }
      if (coupon.usage_limit && coupon.used_count >= coupon.usage_limit) {
        toast.error('This coupon has reached its usage limit');
        setCouponLoading(false);
        return;
      }
      if (coupon.min_order_amount && subtotal < coupon.min_order_amount) {
        toast.error(`Minimum order amount is ৳${coupon.min_order_amount}`);
        setCouponLoading(false);
        return;
      }

      setAppliedCoupon(coupon);
      toast.success('Coupon applied!');
    } catch {
      toast.error('Failed to apply coupon');
    }
    setCouponLoading(false);
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode('');
  };

  const generateInvoiceNumber = () => {
    const date = new Date();
    const y = date.getFullYear().toString().slice(-2);
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const rand = Math.floor(Math.random() * 9999).toString().padStart(4, '0');
    return `INV-${y}${m}-${rand}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    setSubmitting(true);

    try {
      // Create order
      const orderId = crypto.randomUUID();
      const { error: orderError } = await supabase.from('orders').insert({
        id: orderId,
        user_id: user.id,
        total,
        status: 'pending',
        payment_method: paymentMethod,
        coupon_code: appliedCoupon?.code || null,
        discount_amount: discountAmount,
      } as any);
      if (orderError) throw orderError;

      // Create order items
      const orderItems = items.map((item) => ({
        order_id: orderId,
        item_id: item.id,
        item_type: item.type,
        price: item.discount_price ?? item.price,
      }));
      await supabase.from('order_items').insert(orderItems);

      // Create invoice
      await supabase.from('invoices' as any).insert({
        invoice_number: generateInvoiceNumber(),
        order_id: orderId,
        user_id: user.id,
        subtotal,
        discount_amount: discountAmount,
        coupon_code: appliedCoupon?.code || null,
        total,
        billing_name: formData.fullName,
        billing_email: formData.email,
        billing_phone: formData.phone,
        billing_district: formData.district,
        payment_method: paymentMethod,
        payment_status: 'pending',
      });

      // Record coupon usage
      if (appliedCoupon) {
        await supabase.from('coupon_usages' as any).insert({
          coupon_id: appliedCoupon.id,
          user_id: user.id,
          order_id: orderId,
        });
        await supabase.from('coupons' as any).update({ used_count: (appliedCoupon.used_count || 0) + 1 }).eq('id', appliedCoupon.id);
      }

      if (paymentMethod === 'uddoktapay' && total > 0) {
        // Initiate Uddoktapay payment
        const { data: paymentData, error: paymentError } = await supabase.functions.invoke('process-payment', {
          body: {
            orderId,
            amount: total,
            customerName: formData.fullName,
            customerEmail: formData.email,
            customerPhone: formData.phone,
            metadata: { coupon_code: appliedCoupon?.code },
          },
        });

        if (paymentError) throw paymentError;
        if (paymentData?.payment_url) {
          window.location.href = paymentData.payment_url;
          return;
        }
      }

      // Wallet payment
      if (paymentMethod === 'wallet' && total > 0) {
        if (walletBalance < total) {
          toast.error('Insufficient wallet balance');
          setSubmitting(false);
          return;
        }
        const { error: debitError } = await supabase.rpc('debit_wallet' as any, {
          _user_id: user.id,
          _amount: total,
          _description: `Payment for order ${orderId}`,
          _reference_id: orderId,
        });
        if (debitError) throw debitError;

        await supabase.from('orders').update({ status: 'completed' } as any).eq('id', orderId);
        await supabase.from('invoices' as any).update({ payment_status: 'paid', paid_at: new Date().toISOString() }).eq('order_id', orderId);

        for (const item of items) {
          if (item.type === 'course') {
            await supabase.from('enrollments').upsert({
              user_id: user.id,
              course_id: item.id,
              payment_id: orderId,
            }, { onConflict: 'user_id,course_id' } as any);
          }
        }
      }

      // Free order or manual payment
      if (total === 0) {
        await supabase.from('orders').update({ status: 'completed' } as any).eq('id', orderId);
        await supabase.from('invoices' as any).update({ payment_status: 'paid', paid_at: new Date().toISOString() }).eq('order_id', orderId);

        for (const item of items) {
          if (item.type === 'course') {
            await supabase.from('enrollments').upsert({
              user_id: user.id,
              course_id: item.id,
              payment_id: orderId,
            }, { onConflict: 'user_id,course_id' } as any);
          }
        }
      }

      clearCart();
      toast.success('Order placed successfully!');
      navigate('/dashboard');
    } catch (err: any) {
      console.error('Checkout error:', err);
      toast.error(err.message || 'Failed to place order');
    }
    setSubmitting(false);
  };

  const update = (field: string, value: string) => setFormData(prev => ({ ...prev, [field]: value }));

  return (
    <div className="min-h-screen flex flex-col">
      <UtilityBar /><Header />
      <main className="flex-1 pb-14 lg:pb-0">
        <div className="bg-secondary py-4">
          <div className="container"><h1 className="font-heading text-2xl font-bold text-foreground">Checkout</h1></div>
        </div>
        <div className="container py-6">
          <div className="flex flex-col lg:flex-row gap-6">
            <form onSubmit={handleSubmit} className="flex-1 space-y-6">
              {/* Billing Details */}
              <div className="bg-card border rounded-xl p-6 space-y-4">
                <h2 className="font-heading font-bold text-lg">Billing Details</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2"><Label>Full Name *</Label><Input value={formData.fullName} onChange={(e) => update('fullName', e.target.value)} required /></div>
                  <div className="space-y-2"><Label>Email *</Label><Input type="email" value={formData.email} onChange={(e) => update('email', e.target.value)} required /></div>
                  <div className="space-y-2"><Label>Phone *</Label><Input value={formData.phone} onChange={(e) => update('phone', e.target.value)} required /></div>
                  <div className="space-y-2">
                    <Label>District</Label>
                    <Select onValueChange={(v) => update('district', v)}>
                      <SelectTrigger><SelectValue placeholder="Select district" /></SelectTrigger>
                      <SelectContent>{BD_DISTRICTS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              {/* Payment Method */}
              <div className="bg-card border rounded-xl p-6 space-y-4">
                <h2 className="font-heading font-bold text-lg">Payment Method</h2>
                <RadioGroup value={paymentMethod} onValueChange={setPaymentMethod} className="space-y-3">
                  <div className="flex items-center space-x-3 border rounded-lg p-4 cursor-pointer hover:bg-muted/50">
                    <RadioGroupItem value="uddoktapay" id="uddoktapay" />
                    <Label htmlFor="uddoktapay" className="flex items-center gap-2 cursor-pointer flex-1">
                      <Smartphone className="h-5 w-5 text-primary" />
                      <div>
                        <p className="font-medium">bKash / Nagad / Rocket</p>
                        <p className="text-xs text-muted-foreground">Pay via mobile banking (Uddoktapay)</p>
                      </div>
                    </Label>
                  </div>
                  <div className="flex items-center space-x-3 border rounded-lg p-4 cursor-pointer hover:bg-muted/50">
                    <RadioGroupItem value="wallet" id="wallet" disabled={walletBalance <= 0} />
                    <Label htmlFor="wallet" className="flex items-center gap-2 cursor-pointer flex-1">
                      <Wallet className="h-5 w-5 text-primary" />
                      <div>
                        <p className="font-medium">Wallet Balance</p>
                        <p className="text-xs text-muted-foreground">Available: ৳{walletBalance.toLocaleString()}{walletBalance < total ? ' (insufficient for full payment)' : ''}</p>
                      </div>
                    </Label>
                  </div>
                  <div className="flex items-center space-x-3 border rounded-lg p-4 cursor-pointer hover:bg-muted/50">
                    <RadioGroupItem value="manual" id="manual" />
                    <Label htmlFor="manual" className="flex items-center gap-2 cursor-pointer flex-1">
                      <CreditCard className="h-5 w-5 text-primary" />
                      <div>
                        <p className="font-medium">Manual Payment</p>
                        <p className="text-xs text-muted-foreground">Bank transfer or other methods</p>
                      </div>
                    </Label>
                  </div>
                </RadioGroup>
              </div>

              <Button type="submit" className="w-full h-12 bg-accent hover:bg-accent-hover text-accent-foreground font-semibold" disabled={submitting || items.length === 0}>
                {submitting ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Processing...</> : `Place Order — ৳${total.toLocaleString()}`}
              </Button>
            </form>

            {/* Order Summary Sidebar */}
            <div className="lg:w-80 shrink-0 space-y-4">
              <div className="bg-card border rounded-xl p-6 sticky top-20 space-y-4">
                <h3 className="font-heading font-bold text-lg">Order Summary</h3>
                <div className="space-y-3">
                  {items.map((item) => (
                    <div key={item.id} className="flex justify-between text-sm">
                      <span className="truncate mr-2">{item.title}</span>
                      <span className="shrink-0 font-medium">৳{(item.discount_price ?? item.price).toLocaleString()}</span>
                    </div>
                  ))}
                </div>

                {/* Coupon */}
                <div className="border-t pt-4">
                  <Label className="text-sm flex items-center gap-1 mb-2"><Tag className="h-3 w-3" /> Coupon Code</Label>
                  {appliedCoupon ? (
                    <div className="flex items-center justify-between bg-muted rounded-lg p-2">
                      <span className="font-mono text-sm font-bold text-primary">{appliedCoupon.code}</span>
                      <Button variant="ghost" size="sm" onClick={removeCoupon} className="text-destructive text-xs">Remove</Button>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <Input value={couponCode} onChange={(e) => setCouponCode(e.target.value.toUpperCase())} placeholder="Enter code" className="text-sm" />
                      <Button variant="outline" size="sm" onClick={applyCoupon} disabled={couponLoading}>
                        {couponLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Apply'}
                      </Button>
                    </div>
                  )}
                </div>

                <div className="border-t pt-4 space-y-2 text-sm">
                  <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>৳{subtotal.toLocaleString()}</span></div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-primary"><span>Discount</span><span>-৳{discountAmount.toLocaleString()}</span></div>
                  )}
                  <div className="flex justify-between font-heading font-bold text-lg border-t pt-2">
                    <span>Total</span><span>৳{total.toLocaleString()}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer /><BottomNav />
    </div>
  );
};

export default Checkout;
