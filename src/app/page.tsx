'use client';

import { useState } from 'react';
import { Phase } from '@/constants/phaseDefinitions';

export const dynamic = 'force-dynamic';

export default function Home() {
  const [phase, setPhase] = useState<Phase>('INITIAL');
  const [taskId, setTaskId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [showLoading, setShowLoading] = useState(false);

  const handleStart = async () => {
    if (!input.trim() || loading) return;
    setLoading(true);
    const timer = setTimeout(() => setShowLoading(true), 300);
    try {
      const response = await fetch('/api/analysis', {
        method: 'POST',
        body: JSON.stringify({ rawInput: input, taskId: self.crypto.randomUUID() }),
      });
      const res = await response.json();
      setTaskId(res.taskId);
      setResult(res);
      setPhase('ANALYZED');
    } catch (e) {
      console.error(e);
    } finally {
      clearTimeout(timer);
      setLoading(false);
      setShowLoading(false);
    }
  };

  const handleDiagnose = async () => {
    if (loading) return;
    setLoading(true);
    const timer = setTimeout(() => setShowLoading(true), 300);
    try {
      const response = await fetch('/api/diagnosis', {
        method: 'POST',
        body: JSON.stringify({ taskId }),
      });
      const res = await response.json();
      setResult(res);
      setPhase('DIAGNOSED');
    } catch (e) {
      console.error(e);
    } finally {
      clearTimeout(timer);
      setLoading(false);
      setShowLoading(false);
    }
  };

  const handleFinalize = async () => {
    if (loading) return;
    setLoading(true);
    const timer = setTimeout(() => setShowLoading(true), 300);
    try {
      const response = await fetch('/api/artifact', {
        method: 'POST',
        body: JSON.stringify({ taskId }),
      });
      const res = await response.json();
      setResult(res);
      setPhase('COMPLETED');
    } catch (e) {
      console.error(e);
    } finally {
      clearTimeout(timer);
      setLoading(false);
      setShowLoading(false);
    }
  };

  const LoadingOverlay = () => (
    <div className="flex flex-col items-center justify-center p-20">
      <p className="text-sm font-medium text-gray-400 animate-pulse">処理を実行しています</p>
    </div>
  );

  return (
    <div className="w-full">
      {showLoading ? (
        <LoadingOverlay />
      ) : (
        <div key={phase} className="page-enter page-enter-active">
          {/* SCREEN 1: 業務入力 */}
          {phase === 'INITIAL' && (
            <div className="space-y-12">
              <h1 className="text-[32px] font-semibold tracking-tight text-center">
                あなたの業務を入力してください
              </h1>
              <div className="space-y-6">
                <textarea
                  className="gem-input h-64 text-lg p-6 bg-[#F2F2F7]"
                  maxLength={500}
                  placeholder="例：&#10;・新規クライアントへの提案資料作成&#10;・構成の自動生成をしたい&#10;・要点がぼやけてしまうのが悩み"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                />
                <div className="text-[15px] text-[#666666] space-y-2 px-1">
                  <p>・今やっている業務</p>
                  <p>・作りたい成果物</p>
                  <p>・困っている点</p>
                  <p className="pt-4 text-[13px] opacity-60">最大500文字 / 箇条書き可</p>
                </div>
              </div>
              <div className="pt-6">
                <button
                  className="gem-button w-full py-4 text-lg"
                  disabled={!input.trim()}
                  onClick={handleStart}
                >
                  解析する
                </button>
              </div>
            </div>
          )}

          {/* SCREEN 2: 解析結果 */}
          {phase === 'ANALYZED' && (
            <div className="space-y-16">
              <div className="text-center space-y-2">
                <h2 className="text-[28px] font-semibold tracking-tight">解析が完了しました</h2>
                <p className="text-[#007AFF] text-[13px] font-semibold uppercase tracking-wider">Step 01: Analysis</p>
              </div>

              <div className="space-y-12 py-4">
                <div className="space-y-3">
                  <p className="text-[13px] text-[#666666] font-medium uppercase tracking-widest">業務要約</p>
                  <p className="text-2xl leading-relaxed font-medium">
                    {result?.summary}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-8 pt-8 border-t border-[#F2F2F7]">
                  <div className="space-y-2">
                    <p className="text-[13px] text-[#666666] font-medium uppercase tracking-widest">カテゴリ</p>
                    <p className="text-lg font-semibold">{result?.jobCategory}</p>
                  </div>
                  <div className="space-y-2">
                    <p className="text-[13px] text-[#666666] font-medium uppercase tracking-widest">成果物タイプ</p>
                    <p className="text-lg font-semibold">{result?.deliverableType}</p>
                  </div>
                </div>
              </div>

              <div className="pt-8">
                <button className="gem-button w-full py-4 text-lg" onClick={handleDiagnose}>
                  次へ進む
                </button>
              </div>
            </div>
          )}

          {/* SCREEN 3: 診断結果 */}
          {phase === 'DIAGNOSED' && (
            <div className="space-y-16">
              <div className="text-center space-y-2">
                <h2 className="text-[28px] font-semibold tracking-tight">改善ポイントを特定しました</h2>
                <p className="text-[#FF3B30] text-[13px] font-semibold uppercase tracking-wider">Step 02: Diagnosis</p>
              </div>

              <div className="space-y-12 py-4">
                <div className="space-y-3">
                  <p className="text-[13px] text-[#666666] font-medium uppercase tracking-widest">主原因</p>
                  <p className="text-2xl leading-relaxed font-medium">
                    {result?.rootCause}
                  </p>
                </div>

                <div className="space-y-6 pt-8 border-t border-[#F2F2F7]">
                  <p className="text-[13px] text-[#666666] font-medium uppercase tracking-widest">改善ポイント</p>
                  <ul className="space-y-4">
                    {result?.improvements?.map((imp: string, i: number) => (
                      <li key={i} className="flex gap-4 text-xl">
                        <span className="text-[#FF3B30] font-semibold">{i + 1}</span>
                        {imp}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-8 border-t border-[#F2F2F7] flex items-center justify-between">
                  <p className="text-[13px] text-[#666666] font-medium uppercase tracking-widest">参照知識</p>
                  <div className="flex gap-2">
                    {result?.refIds?.map((id: string) => (
                      <span key={id} className="text-[13px] font-medium text-[#666666] bg-[#F2F2F7] px-3 py-1 rounded-full">
                        {id}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-8">
                <button className="gem-button w-full py-4 text-lg" onClick={handleFinalize}>
                  成果物を作成する
                </button>
              </div>
            </div>
          )}

          {/* SCREEN 4: 成果物 */}
          {phase === 'COMPLETED' && (
            <div className="space-y-16 w-full">
              <div className="text-center space-y-2">
                <h2 className="text-[28px] font-semibold tracking-tight">最終成果物が完成しました</h2>
                <p className="text-[#34C759] text-[13px] font-semibold uppercase tracking-wider">Step 03: Artifact</p>
              </div>

              <div className="space-y-12">
                <div className="space-y-4">
                  <p className="text-[13px] text-[#666666] font-medium uppercase tracking-widest">成果物タイトル</p>
                  <h3 className="text-3xl font-bold border-b-2 border-black pb-4">{result?.artifact_title}</h3>
                </div>

                <div className="space-y-4">
                  <p className="text-[13px] text-[#666666] font-medium uppercase tracking-widest">コンテンツ</p>
                  <div className="text-[19px] leading-[1.6] whitespace-pre-wrap">
                    {result?.artifact_body}
                  </div>
                </div>

                <div className="pt-12 border-t border-[#F2F2F7]">
                  <p className="text-[13px] text-[#666666] font-medium uppercase tracking-widest mb-6">利用前提</p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {result?.usage_conditions?.map((cond: string, i: number) => (
                      <div key={i} className="p-4 bg-[#F2F2F7] rounded-xl text-[14px] text-gray-600 text-center">
                        {cond}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-16 items-center pt-8">
                <button
                  className="gem-button w-full py-5 text-xl"
                  onClick={() => {
                    navigator.clipboard.writeText(result?.artifact_body);
                    alert('成果物をコピーしました');
                  }}
                >
                  コピーする
                </button>

                <div className="space-y-3 text-center w-full">
                  <p className="text-[#34C759] font-semibold flex items-center justify-center gap-2">
                    <span className="w-2 h-2 bg-[#34C759] rounded-full"></span>
                    完了しました
                  </p>
                  <p className="text-[#666666] text-[15px]">成果物はそのまま業務に使用できます</p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
