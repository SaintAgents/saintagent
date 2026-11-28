import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sparkles } from 'lucide-react';

export default function CommandGuide({ data }) {
  const [question,setQuestion] = useState(''), navigate = useNavigate();
  const review = (text) => navigate('/MyGuide',{ state:{ commandQuestion:text.slice(0,400) } });
  const critical = data.priorities.data?.rows?.find(row => row.critical);
  const invitation = data.decisions.data?.rows?.[0];
  const opportunity = data.opportunities.data?.rows?.[0];
  const suggestion = critical ? { title:'Review a critical task', why:critical.note, row:critical } : invitation ? { title:'Respond to a meeting invitation', why:'Awaiting your response', row:invitation } : opportunity ? { title:'Review an interest match', why:'Matched your saved interest tags', row:opportunity } : null;
  return <section className="cc-panel cc-guide" data-tone="violet">
    <header className="cc-panel-head"><h2><Sparkles size={17}/> My Guide AI</h2><small>Review before acting</small></header>
    <div className="cc-pad">
      {suggestion ? <p><strong>{suggestion.title}:</strong> <Link className="cc-record" to={suggestion.row.link}>{suggestion.row.label}</Link> · {suggestion.why}</p> : <p>Ask My Guide to help plan your next move.</p>}
      <form className="cc-guide-form" onSubmit={e => { e.preventDefault(); if (question.trim()) review(question.trim()); }}>
        <input className="cc-input" placeholder="Help me organize my week…" aria-label="Ask My Guide a question" value={question} onChange={e => setQuestion(e.target.value)} maxLength={400} />
        <button className="cc-control cc-primary" type="submit" disabled={!question.trim()}>Ask My Guide</button>
      </form>
    </div>
  </section>;
}