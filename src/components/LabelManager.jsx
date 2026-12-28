import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import Modal from './Modal';
import IconButton from './IconButton';
import { LIMITS } from '../utils/helpers';

export default function LabelManager({ labels, actions, onClose }) {
  const [name, setName] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(null);

  const attempt = async (task) => {
    setError(null);
    setBusy(true);
    try {
      await task();
      return true;
    } catch (problem) {
      setError(problem.message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="Labels" onClose={onClose}>
      <form
        className="mt-4 flex gap-2"
        onSubmit={async (event) => {
          event.preventDefault();
          if (await attempt(() => actions.createLabel(name))) setName('');
        }}
      >
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={LIMITS.label}
          placeholder="New label"
          aria-label="New label name"
          className="min-w-0 flex-1 rounded-lg border border-line bg-field px-3 py-2 text-sm focus:border-brand"
        />
        <button
          disabled={busy || !name.trim()}
          className="flex items-center gap-1.5 rounded-lg bg-brand px-3 text-sm font-semibold text-white hover:bg-brand-hover disabled:opacity-50"
        >
          <Plus className="size-4" /> Add
        </button>
      </form>
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}

      {labels.length === 0 ? (
        <p className="mt-5 text-sm text-muted">Add a label such as Work or Travel, then tag notes from their menu.</p>
      ) : (
        <ul className="scroll-thin mt-4 max-h-72 space-y-1 overflow-y-auto">
          {labels.map((label) => (
            <li key={label.id}>
              <div className="flex items-center gap-1">
                <input
                  key={label.name}
                  defaultValue={label.name}
                  maxLength={LIMITS.label}
                  aria-label={`Rename ${label.name}`}
                  className="min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-3 py-2 text-sm hover:bg-field focus:border-brand focus:bg-field"
                  onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
                  onBlur={async (event) => {
                    const input = event.currentTarget;
                    if (input.value.trim() === label.name) return;
                    if (!(await attempt(() => actions.renameLabel(label.id, input.value)))) input.value = label.name;
                  }}
                />
                {confirming === label.id ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => attempt(() => actions.deleteLabel(label.id))}
                    className="rounded-lg bg-danger-soft px-3 py-1.5 text-sm font-semibold text-danger"
                  >
                    Delete label
                  </button>
                ) : (
                  <IconButton icon={Trash2} label={`Delete ${label.name}`} onClick={() => setConfirming(label.id)} />
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
