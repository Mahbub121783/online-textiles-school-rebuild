import { Wallet, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { useWallet, useWalletTransactions } from '@/hooks/useEnrollments';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { format } from 'date-fns';

const InstructorWallet = () => {
  const { data: wallet, isLoading: loadingW } = useWallet();
  const { data: transactions = [], isLoading: loadingT } = useWalletTransactions();

  if (loadingW || loadingT) {
    return <div className="animate-pulse text-muted-foreground py-12 text-center">Loading wallet...</div>;
  }

  const earnings = transactions.filter((tx: any) => tx.type === 'credit');
  const totalEarnings = earnings.reduce((sum: number, tx: any) => sum + Number(tx.amount), 0);

  return (
    <div className="space-y-6">
      <h2 className="font-heading text-2xl font-bold">Instructor Wallet</h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-primary to-primary/80 text-primary-foreground rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-2">
            <Wallet className="h-6 w-6" />
            <span className="text-sm font-medium opacity-80">Available Balance</span>
          </div>
          <p className="font-heading text-3xl font-bold">৳{Number(wallet?.balance ?? 0).toLocaleString()}</p>
        </div>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Total Earnings</CardTitle></CardHeader>
          <CardContent><p className="text-2xl font-bold text-green-600">৳{totalEarnings.toLocaleString()}</p></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Transactions</CardTitle></CardHeader>
          <CardContent><p className="text-2xl font-bold">{transactions.length}</p></CardContent>
        </Card>
      </div>

      <div className="flex gap-3">
        <Button variant="outline" onClick={() => toast.info('Withdrawal requests coming soon!')}>
          Request Withdrawal
        </Button>
      </div>

      <Card>
        <CardHeader><CardTitle>Transaction History</CardTitle></CardHeader>
        <CardContent>
          {transactions.length === 0 ? (
            <p className="text-center py-8 text-muted-foreground">No transactions yet. Earnings from course sales will appear here.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.map((tx: any) => (
                  <TableRow key={tx.id}>
                    <TableCell className="text-sm">{format(new Date(tx.created_at), 'dd MMM yyyy')}</TableCell>
                    <TableCell className="text-sm">{tx.description || '—'}</TableCell>
                    <TableCell>
                      <Badge variant={tx.type === 'credit' ? 'default' : 'destructive'} className="gap-1">
                        {tx.type === 'credit' ? <ArrowDownRight className="h-3 w-3" /> : <ArrowUpRight className="h-3 w-3" />}
                        {tx.type}
                      </Badge>
                    </TableCell>
                    <TableCell className={`text-right font-medium ${tx.type === 'credit' ? 'text-green-600' : 'text-destructive'}`}>
                      {tx.type === 'credit' ? '+' : '-'}৳{Number(tx.amount).toLocaleString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default InstructorWallet;
