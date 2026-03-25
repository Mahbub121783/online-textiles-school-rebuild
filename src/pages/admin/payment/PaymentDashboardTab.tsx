import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { DollarSign, TrendingUp, ArrowDownRight, Clock, User } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const PaymentDashboardTab = () => {
  const [selectedUser, setSelectedUser] = useState<string>('all');

  const { data: orders } = useQuery({
    queryKey: ['payment-orders'],
    queryFn: async () => {
      const { data } = await supabase.from('orders').select('*, user_profiles:user_id(full_name)').order('created_at', { ascending: false }).limit(100);
      return data || [];
    },
  });

  const { data: refunds } = useQuery({
    queryKey: ['payment-refunds-total'],
    queryFn: async () => {
      const { data } = await supabase.from('refund_requests' as any).select('amount, status');
      return data || [];
    },
  });

  const { data: users } = useQuery({
    queryKey: ['payment-users'],
    queryFn: async () => {
      const { data } = await supabase.from('user_profiles').select('id, full_name').order('full_name');
      return data || [];
    },
  });

  const { data: wallets } = useQuery({
    queryKey: ['payment-wallets'],
    queryFn: async () => {
      const { data } = await supabase.from('wallets').select('*, user_profiles:user_id(full_name)');
      return data || [];
    },
  });

  const totalRevenue = orders?.filter(o => o.status === 'completed').reduce((sum, o) => sum + Number(o.total), 0) || 0;
  const totalRefunds = (refunds as any[])?.filter((r: any) => r.status === 'processed').reduce((sum: number, r: any) => sum + Number(r.amount), 0) || 0;
  const pendingOrders = orders?.filter(o => o.status === 'pending').length || 0;
  const netRevenue = totalRevenue - totalRefunds;

  // Payment platform breakdown
  const platformData = orders?.filter(o => o.status === 'completed').reduce((acc: any[], o) => {
    const method = o.payment_method || 'Unknown';
    const existing = acc.find(a => a.name === method);
    if (existing) { existing.amount += Number(o.total); existing.count++; }
    else acc.push({ name: method, amount: Number(o.total), count: 1 });
    return acc;
  }, []) || [];

  const filteredOrders = selectedUser === 'all' ? orders : orders?.filter(o => o.user_id === selectedUser);

  return (
    <div className="space-y-6">
      {/* Metric Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <DollarSign className="h-4 w-4" /> Total Revenue
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-primary">৳{totalRevenue.toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <ArrowDownRight className="h-4 w-4" /> Total Refunds
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-destructive">৳{totalRefunds.toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <TrendingUp className="h-4 w-4" /> Net Revenue
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-success">৳{netRevenue.toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Clock className="h-4 w-4" /> Pending Orders
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{pendingOrders}</p>
          </CardContent>
        </Card>
      </div>

      {/* Revenue by Platform Chart */}
      {platformData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Revenue by Payment Platform</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={platformData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="name" className="text-xs" />
                <YAxis className="text-xs" />
                <Tooltip formatter={(value: number) => `৳${value.toLocaleString()}`} />
                <Bar dataKey="amount" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* User/Instructor Financial Selector */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <User className="h-4 w-4" /> Account-wise Payment Breakdown
            </CardTitle>
            <Select value={selectedUser} onValueChange={setSelectedUser}>
              <SelectTrigger className="w-[250px]"><SelectValue placeholder="Filter by user" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Users</SelectItem>
                {users?.map(u => (
                  <SelectItem key={u.id} value={u.id}>{u.full_name || 'Unnamed'}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {selectedUser !== 'all' && wallets && (
            <div className="mb-4 p-3 bg-secondary rounded-lg">
              <p className="text-sm"><span className="font-medium">Wallet Balance:</span> ৳{wallets.find(w => w.user_id === selectedUser)?.balance?.toLocaleString() || '0'}</p>
            </div>
          )}
          <div className="rounded-md border overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order ID</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredOrders?.slice(0, 50).map((order: any) => (
                  <TableRow key={order.id}>
                    <TableCell className="font-mono text-xs">{order.id.slice(0, 8)}...</TableCell>
                    <TableCell>{order.user_profiles?.full_name || 'Unknown'}</TableCell>
                    <TableCell className="font-medium">৳{Number(order.total).toLocaleString()}</TableCell>
                    <TableCell><Badge variant="outline">{order.payment_method || 'N/A'}</Badge></TableCell>
                    <TableCell>
                      <Badge variant={order.status === 'completed' ? 'default' : order.status === 'pending' ? 'secondary' : 'destructive'}>
                        {order.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {order.created_at ? new Date(order.created_at).toLocaleDateString() : '—'}
                    </TableCell>
                  </TableRow>
                ))}
                {(!filteredOrders || filteredOrders.length === 0) && (
                  <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-8">No orders found</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default PaymentDashboardTab;
