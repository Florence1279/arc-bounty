"use client";
import { useEffect, useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { parseEther, formatEther } from "viem";
import { ConnectButton } from "./ConnectButton";

const ADDR = (process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || "0x0") as `0x${string}`;
const ABI = [
  { name: "post", type: "function", stateMutability: "payable", inputs: [{ name: "title", type: "string" }, { name: "desc", type: "string" }], outputs: [] },
  { name: "claim", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "approve", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "cancel", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "getBounty", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ type: "tuple", components: [{ name: "poster", type: "address" }, { name: "title", type: "string" }, { name: "description", type: "string" }, { name: "reward", type: "uint256" }, { name: "claimer", type: "address" }, { name: "status", type: "uint8" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "totalBounties", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;

const STATUS = ["Open","Claimed","Done","Cancelled"];
const STATUS_COLOR = ["text-green-400","text-yellow-400","text-blue-400","text-gray-500"];
const STATUS_BG = ["bg-green-500/20 border-green-500/30","bg-yellow-500/20 border-yellow-500/30","bg-blue-500/20 border-blue-500/30","bg-gray-800 border-gray-700"];
const fmt = (a: string) => `${a.slice(0,6)}...${a.slice(-4)}`;

export default function App() {
  const { address, isConnected } = useAccount();
  const [tab, setTab] = useState<"browse"|"post">("browse");
  const [viewId, setViewId] = useState("0");
  const [form, setForm] = useState({ title: "", desc: "", reward: "10" });

  const { data: total, refetch: refetchTotal } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalBounties" });
  const { data: bounty, refetch: refetchBounty } = useReadContract({ address: ADDR, abi: ABI, functionName: "getBounty", args: [BigInt(viewId || "0")] });

  const { writeContract, data: txHash, isPending, reset } = useWriteContract();
  const { isSuccess, isLoading: isConfirming } = useWaitForTransactionReceipt({ hash: txHash, query: { enabled: !!txHash } });

  useEffect(() => {
    if (!isSuccess) return;
    refetchTotal(); refetchBounty();
    setForm({ title: "", desc: "", reward: "10" }); reset(); setTab("browse");
  }, [isSuccess]); // eslint-disable-line

  const busy = isPending || isConfirming;
  const isPoster = address?.toLowerCase() === bounty?.poster.toLowerCase();
  const isClaimer = address?.toLowerCase() === bounty?.claimer.toLowerCase();

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col">
      <header className="border-b border-gray-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-2xl">🎯</span>
          <span className="font-bold text-lg">Arc Bounty</span>
          <span className="text-xs bg-orange-500/20 text-orange-400 border border-orange-500/30 px-2 py-0.5 rounded-full">{total?.toString() ?? "0"} bounties</span>
        </div>
        <ConnectButton />
      </header>

      <main className="flex-1 max-w-xl mx-auto w-full px-4 py-8 space-y-6">
        <div className="text-center space-y-1">
          <h1 className="text-4xl font-extrabold bg-gradient-to-br from-orange-400 to-red-500 bg-clip-text text-transparent">Bounty Board 🎯</h1>
          <p className="text-gray-400 text-sm">Post tasks, earn USDC rewards on Arc</p>
        </div>

        {busy && <div className="text-center text-sm text-orange-400 bg-orange-500/10 border border-orange-500/20 rounded-xl py-3 animate-pulse">{isPending ? "Confirm in wallet..." : "Processing..."}</div>}

        <div className="flex gap-2">
          {(["browse","post"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} className={`flex-1 py-2 rounded-xl text-sm font-semibold capitalize transition-all ${tab===t?"bg-orange-500 text-black":"bg-gray-800 text-gray-400 hover:bg-gray-700"}`}>{t === "post" ? "Post Bounty" : "Browse"}</button>
          ))}
        </div>

        {tab === "post" && (
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
            <div className="space-y-1">
              <label className="text-xs text-gray-500 uppercase tracking-wider">Task Title</label>
              <input value={form.title} onChange={e => setForm(f=>({...f,title:e.target.value}))} placeholder="Build a landing page..." className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-orange-500" />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-gray-500 uppercase tracking-wider">Description</label>
              <textarea value={form.desc} onChange={e => setForm(f=>({...f,desc:e.target.value}))} rows={3} placeholder="Detailed requirements..." className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-orange-500 resize-none" />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-gray-500 uppercase tracking-wider">Reward (USDC)</label>
              <input value={form.reward} onChange={e => setForm(f=>({...f,reward:e.target.value}))} type="number" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-orange-500" />
            </div>
            <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "post", args: [form.title, form.desc], value: parseEther(form.reward||"0") })} disabled={!isConnected||busy||!form.title} className="w-full py-3 font-bold rounded-xl bg-gradient-to-r from-orange-400 to-red-500 text-black hover:opacity-90 disabled:opacity-40 transition-all">
              {busy ? "Posting..." : `Post Bounty (${form.reward} USDC) 🎯`}
            </button>
          </div>
        )}

        {tab === "browse" && (
          <div className="space-y-4">
            <input value={viewId} onChange={e => setViewId(e.target.value)} placeholder="Bounty ID" type="number" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-orange-500" />
            {bounty && (
              <div className={`bg-gray-900 border rounded-2xl p-6 space-y-4 ${STATUS_BG[bounty.status]}`}>
                <div className="flex justify-between items-start">
                  <div><h3 className="font-bold text-lg">{bounty.title}</h3><p className="text-xs text-gray-500">by {fmt(bounty.poster)}</p></div>
                  <span className={`text-xs px-2 py-1 rounded-full font-semibold border ${STATUS_BG[bounty.status]} ${STATUS_COLOR[bounty.status]}`}>{STATUS[bounty.status]}</span>
                </div>
                <p className="text-sm text-gray-400">{bounty.description}</p>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Reward</span>
                  <span className="font-bold text-orange-400">{formatEther(bounty.reward)} USDC</span>
                </div>
                {bounty.claimer !== "0x0000000000000000000000000000000000000000" && (
                  <div className="text-sm text-gray-400">Claimed by: <span className="font-mono text-yellow-400">{fmt(bounty.claimer)}</span></div>
                )}
                <div className="flex gap-2 flex-wrap">
                  {bounty.status === 0 && !isPoster && (
                    <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "claim", args: [BigInt(viewId)] })} disabled={!isConnected||busy} className="flex-1 py-2 bg-orange-500 text-black font-bold rounded-xl hover:bg-orange-400 disabled:opacity-40">{busy?"...":"Claim Bounty"}</button>
                  )}
                  {bounty.status === 1 && isPoster && (
                    <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "approve", args: [BigInt(viewId)] })} disabled={busy} className="flex-1 py-2 bg-green-500 text-black font-bold rounded-xl hover:bg-green-400 disabled:opacity-40">{busy?"...":"Approve & Pay"}</button>
                  )}
                  {bounty.status === 0 && isPoster && (
                    <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "cancel", args: [BigInt(viewId)] })} disabled={busy} className="flex-1 py-2 bg-gray-700 text-white font-bold rounded-xl hover:bg-gray-600 disabled:opacity-40">{busy?"...":"Cancel"}</button>
                  )}
                  {bounty.status === 1 && isClaimer && <div className="text-sm text-yellow-400 w-full text-center">Waiting for approval...</div>}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="border-t border-gray-800 py-4 text-center text-gray-600 text-xs">
        Built on <a href="https://arc.network" target="_blank" rel="noopener noreferrer" className="text-orange-400 hover:underline">Arc Network</a>
      </footer>
    </div>
  );
}
