import React, { useEffect, useId, useRef } from 'react';
import { AlertCircle } from 'lucide-react';
import { EventChoice, GameEvent } from '../engine/types';

interface EventModalProps {
  event: GameEvent | null;
  queueRemaining?: number;
  onChoose: (choice: EventChoice) => void;
}

export const EventModal: React.FC<EventModalProps> = ({ event, queueRemaining = 0, onChoose }) => {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dlg = ref.current;
    if (!dlg) return;
    if (event && !dlg.open) {
      dlg.showModal();
    } else if (!event && dlg.open) {
      dlg.close();
    }
  }, [event]);

  if (!event) return null;

  const barTone =
    event.category === 'crime' || event.category === 'drama'
      ? 'crimson'
      : event.category === 'money'
      ? 'emerald'
      : event.category === 'viral'
      ? 'amber'
      : 'navy';

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
      }}
    >
      <div className="game-dialog-card">
        <div className={`game-dialog-bar ${barTone}`}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <AlertCircle size={15} />
            <span>{event.tag}</span>
          </span>
          {queueRemaining > 0 && (
            <span className="tabular" style={{ fontSize: 10.5, opacity: 0.9 }}>
              +{queueRemaining} lagi
            </span>
          )}
        </div>
        <div className="game-dialog-body">
          <h1 id={titleId} className="modal-heading">
            {event.title}
          </h1>
          <p className="modal-body">{event.body}</p>
          <div className="choice-stack">
            {event.choices.map((choice, idx) => (
              <button
                key={choice.id}
                type="button"
                autoFocus={idx === 0}
                className="choice-btn"
                onClick={() => onChoose(choice)}
              >
                <span className="choice-label">{choice.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </dialog>
  );
};
