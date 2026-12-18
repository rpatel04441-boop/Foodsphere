import React, { useRef, useState } from 'react';
import { Bot, Send, Sparkles, User } from 'lucide-react';
import api from '../services/api';
import BrandLogo from '../components/BrandLogo';

const SAMPLE_QUESTIONS = [
  "What are today's total sales?",
  'Which food item sells the most?',
  'Recommend popular vegetarian dishes',
  'Recommend dishes based on previous orders',
  'Suggest food combinations from order history',
  'Analyze sales by food category',
  'Identify slow-moving products',
  'Which ingredients are running low?',
  'How many orders were completed today?',
  "What was last month's revenue?",
];

function AssistantDataCard({ data }) {
  if (!data || Object.keys(data).length === 0) return null;

  const listEntry = Object.entries(data).find(([, val]) => Array.isArray(val));
  const scalarEntries = Object.entries(data).filter(([, val]) => !Array.isArray(val) && typeof val !== 'object');

  return (
    <div className="mt-3 space-y-2.5">
      {scalarEntries.length > 0 && (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {scalarEntries.map(([k, v]) => (
            <div key={k} className="rounded-xl border border-slate-200 bg-white px-3 py-2">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                {k.replaceAll('_', ' ')}
              </p>
              <p className="mt-0.5 font-heading text-sm font-bold text-[#101D32]">
                {typeof v === 'number' && (k.includes('sales') || k.includes('revenue') || k.includes('value'))
                  ? `₹${Number(v).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
                  : String(v)}
              </p>
            </div>
          ))}
        </div>
      )}

      {listEntry && listEntry[1].length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[10px] uppercase text-[#64748B]">
              <tr>
                {Object.keys(listEntry[1][0]).map((col) => (
                  <th key={col} className="px-3 py-2">{col.replaceAll('_', ' ')}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {listEntry[1].map((row, rIdx) => (
                <tr key={rIdx}>
                  {Object.entries(row).map(([col, val]) => (
                    <td key={col} className="px-3 py-2 font-medium text-[#1E293B]">
                      {typeof val === 'number' &&
                      (col.includes('revenue') || col.includes('total') || col.includes('price'))
                        ? `₹${Number(val).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
                        : String(val ?? '—')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function AiAssistantPage() {
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      dataType: 'historical_fact',
      text: 'Hello! I am FoodSphere AI. Ask me about today’s sales, popular or vegetarian dish recommendations, food combinations, category sales analysis, slow-moving products, or low inventory alerts.',
      data: null,
    },
  ]);
  const [asking, setAsking] = useState(false);
  const inFlightRef = useRef(false);

  const sendQuestion = async (qText) => {
    const clean = qText.trim();
    if (!clean || asking || inFlightRef.current) return;
    inFlightRef.current = true;
    setMessages((prev) => [...prev, { role: 'user', text: clean }]);
    setQuestion('');
    setAsking(true);

    try {
      const res = await api.post('/ai/assistant', { question: clean });
      const d = res.data;
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: d.answer,
          intent: d.intent,
          dataType: d.data_type,
          data: d.data,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: err.response?.data?.message || 'Unable to reach FoodSphere AI right now.',
          data: null,
        },
      ]);
    } finally {
      inFlightRef.current = false;
      setAsking(false);
    }
  };

  return (
    <div className="mx-auto flex h-[calc(100vh-8rem)] max-w-5xl flex-col gap-3.5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#101D32] px-6 py-4 text-white">
        <div className="flex items-center gap-3">
          <BrandLogo variant="dark" size={40} showText={false} />
          <div>
            <h1 className="font-heading text-lg font-bold">FoodSphere AI Assistant</h1>
            <p className="text-xs text-slate-300">
              Connected to 88-dish MySQL catalogue • Safe parameterized analytics & ML recommendations
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-300">
          <Sparkles className="h-3.5 w-3.5" />
          Live DB + ML Connected
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {SAMPLE_QUESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            disabled={asking}
            onClick={() => sendQuestion(q)}
            className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#101D32] shadow-sm transition hover:border-[#F59E0B] hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {q}
          </button>
        ))}
      </div>

      <div className="card flex-1 space-y-4 overflow-y-auto p-5">
        {messages.map((msg, idx) => (
          <div key={idx} className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            {msg.role === 'assistant' && (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#101D32] text-[#F59E0B]">
                <Bot className="h-5 w-5" />
              </div>
            )}
            <div
              className={`max-w-2xl rounded-2xl px-4 py-3 text-sm ${
                msg.role === 'user'
                  ? 'bg-[#101D32] text-white'
                  : 'border border-slate-200 bg-[#F8FAFC] text-[#1E293B]'
              }`}
            >
              {msg.role === 'assistant' && msg.dataType && (
                <div className="mb-1.5">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                      msg.dataType === 'ai_prediction'
                        ? 'bg-amber-100 text-amber-800'
                        : msg.dataType === 'ai_recommendation'
                        ? 'bg-sky-100 text-sky-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {msg.dataType === 'ai_prediction'
                      ? 'AI Prediction'
                      : msg.dataType === 'ai_recommendation'
                      ? 'AI Recommendation'
                      : 'Verified DB Fact'}
                  </span>
                </div>
              )}
              <p className="leading-relaxed">{msg.text}</p>
              {msg.role === 'assistant' && <AssistantDataCard data={msg.data} />}
            </div>
            {msg.role === 'user' && (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F59E0B] text-[#101D32]">
                <User className="h-5 w-5" />
              </div>
            )}
          </div>
        ))}
        {asking && (
          <div className="text-xs font-medium text-[#64748B]">FoodSphere AI is analyzing live data...</div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendQuestion(question);
        }}
        className="flex gap-3"
      >
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask FoodSphere AI about veg picks, food combos, category sales, slow items, or forecasts..."
          className="input-field flex-1 py-3"
        />
        <button type="submit" disabled={asking} className="btn-accent px-5">
          <Send className="h-4 w-4" />
          Ask AI
        </button>
      </form>
    </div>
  );
}
