import { useMemo, useState } from 'react';
import { activeDeck, useStore } from './store.js';
import Practice from './components/Practice.jsx';
import Deck from './components/Deck.jsx';
import Progress from './components/Progress.jsx';
import Footer from './components/Footer.jsx';

const VIEWS = [['practice', 'Practice'], ['deck', 'Deck'], ['progress', 'Progress']];

export default function App() {
  const store = useStore();
  const [view, setView] = useState('practice');
  const deck = useMemo(() => activeDeck(store.state.settings), [store.state.settings]);

  return (
    <div className="app">
      <header className="masthead">
        <h1>Chess Cards</h1>
        <nav aria-label="Main">
          {VIEWS.map(([id, label]) => (
            <button key={id} type="button" aria-current={view === id ? 'page' : undefined} onClick={() => setView(id)}>
              {label}
            </button>
          ))}
        </nav>
      </header>
      {store.saveFailed && (
        <p className="banner" role="alert">
          Progress can’t be saved in this browser. Allow site storage or leave private browsing to keep it.
        </p>
      )}
      <main>
        {view === 'practice' && <Practice store={store} deck={deck} openDeck={() => setView('deck')} />}
        {view === 'deck' && <Deck store={store} deck={deck} practise={() => setView('practice')} />}
        {view === 'progress' && <Progress store={store} />}
      </main>
      <Footer />
    </div>
  );
}
