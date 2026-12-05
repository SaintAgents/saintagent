import React, { useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { downloadAssistantReply, splitAssistantMessage } from '@/components/myassistant/assistantMessageContext';

export default function AssistantMessages({ chat, greeting, onPrompt, voice, onSupport, onReviewBio, onSaveObjective }) {
  const scroll = useRef(null);
  const follow = useRef(true);
  useEffect(() => { if (follow.current && scroll.current) scroll.current.scrollTop = scroll.current.scrollHeight; }, [chat.messages]);
  const messages = chat.messages.filter(message => !message.hidden && ['assistant', 'user'].includes(message.role) && typeof message.content === 'string' && message.content.trim());
  return <div ref={scroll} onScroll={e => { const el = e.currentTarget; follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48; }} className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4 text-sm">
    {chat.loading && <p role="status">Opening your conversation…</p>}
    {!chat.loading && !messages.length && <div className="space-y-3">
      <p>{greeting || 'What would you like to accomplish?'}</p>
      <div className="flex flex-wrap gap-2"><Button size="sm" onClick={() => onPrompt('Help me plan my priorities today.')}>Plan my priorities</Button><Button size="sm" onClick={onSupport}>Get page help</Button><Button size="sm" onClick={() => onPrompt('Help me draft a message.')}>Draft a message</Button></div>
    </div>}
    {!chat.loading && !messages.length && <details><summary className="cursor-pointer">More ways to get help</summary><div className="mt-2 flex flex-wrap gap-2">{[['Planning', 'Help me break an objective into actionable steps.'], ['Research', 'Help me plan research for a project.'], ['Navigation', 'Which SaintAgent pages should I use to find projects and collaborators?']].map(([label, prompt]) => <Button size="sm" key={label} onClick={() => onPrompt(prompt)}>{label}</Button>)}</div></details>}
    {messages.map((message, index) => {
      const own = message.role === 'user';
      const { text, context } = own ? splitAssistantMessage(message.content) : {};
      return <article key={message.id || index} className={`max-w-full space-y-1 break-words border-l-2 pl-3 ${own ? 'border-primary' : 'border-border'}`}>
        <strong>{own ? 'You' : 'Assistant'}</strong>
        {own ? <>{context?.page && <p className="text-xs text-muted-foreground">Page: {context.page}{context.recordHint ? ' · record reference' : ''}{context.selectedText ? ' · selected text' : ''}{context.document ? ` · private attachment: ${context.document.name}` : ''}</p>}<p className="whitespace-pre-wrap">{text}</p></>
          : <><div className="space-y-2 [&_h1]:font-semibold [&_h2]:font-semibold [&_h3]:font-semibold [&_ol]:list-decimal [&_ul]:list-disc [&_ol]:pl-5 [&_ul]:pl-5 [&_li+li]:mt-1"><ReactMarkdown skipHtml components={{ img: () => null, pre: ({node, ...props}) => <pre className="overflow-x-auto" {...props} />, a: ({node, href, children}) => /^\/(?![\\/])/.test(href || '') ? <Link to={href} className="underline">{children}</Link> : <a href={href} target="_blank" rel="noopener noreferrer" className="underline">{children}</a> }}>{message.content}</ReactMarkdown></div>
          <details><summary className="cursor-pointer text-xs">Use this reply</summary><div className="flex flex-wrap gap-1">
            {voice.canSpeak && <Button size="sm" variant="ghost" onClick={() => voice.speak(message.content)}>Read aloud</Button>}
            <Button size="sm" variant="ghost" onClick={() => downloadAssistantReply(message.content)}>Download Markdown</Button>
            <Button size="sm" variant="ghost" onClick={() => onSaveObjective(message.content)}>Review as objective</Button>
            <Button size="sm" variant="ghost" onClick={() => onReviewBio(message.content)}>Review as profile bio</Button>
          </div></details></>}
      </article>;
    })}
    {(chat.sending || chat.messages.some(message => message.tool_calls?.some(call => ['pending', 'running', 'in_progress'].includes(call.status)))) && <p role="status">Processing…</p>}
    {chat.error && <p role="alert">{chat.error}</p>}
    {chat.retry && <Button size="sm" onClick={chat.retry}>Retry</Button>}
  </div>;
}