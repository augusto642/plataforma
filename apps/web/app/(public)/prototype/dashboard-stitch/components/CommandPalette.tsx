import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type RefObject,
} from 'react';
import styles from '../dashboard-stitch.module.css';
import { Icon } from './Icon';

export interface CommandActionItem {
  label: string;
  hint: string;
  onSelect: () => void;
}

export function CommandPalette({
  open,
  actions,
  onClose,
  inputRef,
}: {
  open: boolean;
  actions: CommandActionItem[];
  onClose: () => void;
  inputRef: RefObject<HTMLInputElement>;
}) {
  const [query, setQuery] = useState('');
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  if (!open) return null;

  const filtered = actions.filter((item) =>
    item.label.toLowerCase().includes(query.trim().toLowerCase()),
  );

  function handleKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (!dialogRef.current) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      const items = Array.from(
        dialogRef.current.querySelectorAll<HTMLButtonElement>(`.${styles.cmdItem}`),
      );
      if (items.length === 0) return;
      event.preventDefault();
      const idx = items.indexOf(document.activeElement as HTMLButtonElement);
      const next =
        event.key === 'ArrowDown'
          ? items[(idx + 1) % items.length]
          : items[(idx - 1 + items.length) % items.length];
      next?.focus();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
      'input:not([disabled]), button:not([disabled])',
    );
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <div className={styles.cmdOverlay}>
      <button
        type="button"
        className={styles.tutorBackdrop}
        aria-label="Fechar atalhos"
        onClick={onClose}
      />
      <div
        ref={dialogRef}
        className={styles.cmdDialog}
        role="dialog"
        aria-modal="true"
        aria-label="Paleta de atalhos rápidos"
        onKeyDown={handleKeyDown}
      >
        <div className={styles.cmdSearchRow}>
          <Icon name="search" />
          <input
            ref={inputRef}
            aria-label="Buscar atalhos e seções"
            placeholder="Ir para seção, abrir Lumi ou simular envio..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <kbd>ESC</kbd>
        </div>
        <ul className={styles.cmdList}>
          {filtered.map((item) => (
            <li key={item.label}>
              <button
                type="button"
                className={styles.cmdItem}
                onClick={() => {
                  setQuery('');
                  onClose();
                  item.onSelect();
                }}
              >
                <span>{item.label}</span>
                <small>{item.hint}</small>
              </button>
            </li>
          ))}
          {filtered.length === 0 && (
            <li className={styles.cmdEmpty}>Nenhum atalho encontrado.</li>
          )}
        </ul>
      </div>
    </div>
  );
}
