import { Wallet, Plus, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { useWallet, useWalletTransactions } from '@/hooks/useEnrollments';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from '@/hooks/use-toast';
import { format } from 'date-fns';

const WalletPage = () => {
  const { data: wallet, isLoading: loadingW } = useWallet();
  const { data: transactions = [], isLoading: loadingT } = useWalletTransactions();

  if (loadingW || loadingT) {
    return <div className="animate-pulse text-muted-foreground py-12 text-center">Loading wallet...</div>;
  }

  return (
    <div className="space-y-6">
      <h2 className="font-heading text-2xl font-bold">Wallet</h2>

      {/* Balance Card */}
      <div className="bg-gradient-to-br from-primary to-primary/80 text-primary-foreground rounded-2xl p-6 md:p-8">
        <div className="flex items-center gap-3 mb-2">
          <Wallet className="h-6 w-6" />
          <span className="text-sm font-medium opacity-80">Available Balance</span>
        </div>
        <p className="font-heading text-4xl md:text-5xl font-bold">৳{Number(wallet?.balance ?? 0).toLocaleString()}</p>
        <div className="mt-6">
          <Button
            variant="secondary"
            className="gap-2"
            onClick={() => toast({ title: 'Coming Soon', description: 'Fund adding via bKash/Nagad will be available soon.' })}
          >
            <Plus className="h-4 w-4" /> Add Funds
          </Button>
        </div>
      </div>

      {/* Transaction History */}
      <div className="bg-card border rounded-xl p-6">
        <h3 className="font-heading font-bold text-lg mb-4">Transaction History</h3>
        {transactions.length === 0 ? (
          <p className="text-center py-8 text-muted-foreground">No transactions yet.</p>
        ) : (
          <div className="overflow-x-auto">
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
          </div>
        )}
      </div>
    </div>
  );
};

export default WalletPage;
