import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';
import { FileText, Download } from 'lucide-react';

const InvoicesPage = () => {
  const { user } = useAuth();

  const { data: invoices, isLoading } = useQuery({
    queryKey: ['my-invoices', user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('invoices' as any)
        .select('*')
        .eq('user_id', user!.id)
        .order('created_at', { ascending: false });
      return data ?? [];
    },
    enabled: !!user,
  });

  const statusBadge = (status: string) => {
    switch (status) {
      case 'paid': return <Badge variant="default">Paid</Badge>;
      case 'pending': return <Badge variant="secondary">Pending</Badge>;
      case 'failed': return <Badge variant="destructive">Failed</Badge>;
      default: return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="font-heading text-2xl font-bold flex items-center gap-2">
        <FileText className="h-6 w-6" /> My Invoices
      </h2>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice #</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Payment</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
              ) : invoices?.length === 0 ? (
                <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No invoices yet.</TableCell></TableRow>
              ) : (
                invoices?.map((inv: any) => (
                  <TableRow key={inv.id}>
                    <TableCell className="font-mono font-medium">{inv.invoice_number}</TableCell>
                    <TableCell className="text-sm">{inv.created_at ? format(new Date(inv.created_at), 'MMM d, yyyy') : '—'}</TableCell>
                    <TableCell>
                      <div>
                        <span className="font-medium">৳{Number(inv.total).toLocaleString()}</span>
                        {inv.discount_amount > 0 && (
                          <span className="text-xs text-muted-foreground ml-1">(saved ৳{Number(inv.discount_amount).toLocaleString()})</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{statusBadge(inv.payment_status ?? 'pending')}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{inv.payment_method || '—'}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default InvoicesPage;
