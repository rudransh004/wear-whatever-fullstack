import Image from "next/image";
import { prisma } from "../../../lib/prisma";

export default async function AdminInventoryPage() {
  const products = await prisma.product.findMany({
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="max-w-7xl mx-auto space-y-10 pb-20">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-4xl font-black uppercase italic tracking-tighter text-foreground">Database Core</h2>
          <p className="font-mono text-xs text-ink-500 uppercase tracking-widest mt-1">Live Product Inventory</p>
        </div>
        <button className="bg-accent text-black px-6 py-3 font-mono text-xs font-black uppercase tracking-widest hover:bg-foreground hover:text-void transition-colors">
          + Add Item
        </button>
      </div>

      <div className="bg-ink-950 border border-foreground/10 overflow-x-auto">
        <table className="w-full text-left text-sm font-mono whitespace-nowrap">
          <thead className="bg-void text-ink-500 border-b border-foreground/10 text-[10px] uppercase tracking-widest">
            <tr>
              <th className="p-4">SKU / Image</th>
              <th className="p-4">Name</th>
              <th className="p-4">Category</th>
              <th className="p-4">Price</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-foreground/5">
            {products.map((product) => (
              <tr key={product.id} className="hover:bg-foreground/[0.03]">
                <td className="p-4">
                  <div className="w-10 h-12 bg-ink-900 border border-foreground/10 overflow-hidden relative">
                    {/* Guard: next/image throws on an empty src, which crashed the whole page */}
                    {product.images[0] ? (
                      <Image
                        src={product.images[0]}
                        alt={product.name}
                        fill
                        sizes="40px"
                        className="object-cover opacity-80"
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center text-ink-600 font-mono text-[8px] uppercase">No img</div>
                    )}
                  </div>
                </td>
                <td className="p-4 text-foreground uppercase text-xs font-bold">{product.name}</td>
                <td className="p-4 text-ink-400 text-[10px]">{product.category}</td>
                <td className="p-4 text-accent-ink font-bold">₹{product.price}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}