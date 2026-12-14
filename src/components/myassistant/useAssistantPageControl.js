import { useRef, useState } from 'react';
import { applyPageAction, controlCommand, preparePageAction } from '@/components/myassistant/assistantControlCommand';

export default function useAssistantPageControl(enabled, pageKey) {
  const [state, setState] = useState(null);
  const pending = useRef(null);
  const clear = () => { pending.current = null; setState(null); };
  function request(text) {
    const command = controlCommand(text);
    if (!command || (!enabled && !command.explicit)) return false;
    const result = enabled ? preparePageAction(command) : { message: 'Turn on Take Control to work with page controls.' };
    pending.current = result.node ? result : null;
    setState({ ...result, pageKey });
    return true;
  }
  function decide(approve) {
    if (!enabled || state?.pageKey !== pageKey || !pending.current || pending.current.node !== state.node) return;
    const action = pending.current;
    pending.current = null;
    setState({ pageKey, message: approve ? applyPageAction(action) : 'Action cancelled. Nothing changed.' });
  }
  return { state: state?.pageKey === pageKey && (enabled || state.message) ? state : null, request, decide, clear };
}