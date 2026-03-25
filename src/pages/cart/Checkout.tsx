import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useCartStore } from '@/stores/cartStore';
import { useAuth } from '@/hooks/useAuth';
import { BD_DISTRICTS } from '@/lib/constants';
import { toast } from '@/hooks/use-toast';
import UtilityBar from '@/components/layout/UtilityBar';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import BottomNav from '@/components/layout/BottomNav';

const Checkout = () => {
  const { items, getTotal } = useCartStore();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ fullName: '', email: '', phone: '', district: '' });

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    toast({ title: 'Order placed!', description: 'Redirecting to payment...' });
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
            <form onSubmit={handleSubmit} className="flex-1 space-y-4 bg-card border rounded-xl p-6">
              <h2 className="font-heading font-bold text-lg mb-4">Billing Details</h2>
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
              <Button type="submit" className="w-full h-12 bg-accent hover:bg-accent-hover text-accent-foreground font-semibold mt-4">Place Order — ৳{getTotal().toLocaleString()}</Button>
            </form>
            <div className="lg:w-80 shrink-0">
              <div className="bg-card border rounded-xl p-6 sticky top-20">
                <h3 className="font-heading font-bold text-lg mb-4">Order Summary</h3>
                <div className="space-y-3">
                  {items.map((item) => (
                    <div key={item.id} className="flex justify-between text-sm">
                      <span className="truncate mr-2">{item.title}</span>
                      <span className="shrink-0 font-medium">৳{(item.discount_price ?? item.price).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
                <div className="border-t mt-4 pt-4 flex justify-between font-heading font-bold text-lg">
                  <span>Total</span><span>৳{getTotal().toLocaleString()}</span>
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
