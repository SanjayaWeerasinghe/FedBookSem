import React, { useState, useEffect } from 'react';
import {
  getAllReviews,
  getFeed,
  getRecommendations,
  getMLRecommendations,
} from '../api/client';
import { useAuth } from '../context/AuthContext';
import ReviewCard from '../components/ReviewFeed/ReviewCard';
import Toast from '../components/Layout/Toast';
import BookCover from '../components/BookCover';
import ReceptionBadges from '../components/ReceptionBadges';
import { Link } from 'react-router-dom';

// Fallback seed when the user has no reviewed books yet: use a generic prompt
const FALLBACK_SEED_TEXT = 'a well-loved novel with rich characters';

export default function FeedPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState('discover');
  const [allReviews, setAllReviews] = useState([]);
  const [myFeed, setMyFeed] = useState([]);
  const [recs, setRecs] = useState([]);
  const [mlStrategy, setMlStrategy] = useState('semantic'); // semantic | cross-encoder | linear | learned
  const [toast, setToast] = useState('');

  // Load base data
  useEffect(() => {
    getAllReviews().then(setAllReviews).catch(() => {});
    if (user) {
      getFeed().then(setMyFeed).catch(() => {});
    }
  }, [user]);

  // Load ML recommendations when the "For You" tab opens or strategy changes.
  // Seed the query with the user's most recently reviewed book if possible;
  // otherwise fall back to a generic prompt so cold-start users see something.
  useEffect(() => {
    if (!user || tab !== 'foryou') return;

    const seedIsbn = myFeed.find((r) => r.book?.isbn)?.book?.isbn
      || allReviews.find((r) => r.book?.isbn)?.book?.isbn;

    const params = seedIsbn
      ? { isbn: seedIsbn, k: 12 }
      : { text: FALLBACK_SEED_TEXT, k: 12 };

    if (mlStrategy !== 'semantic') params.reRank = mlStrategy;

    getMLRecommendations(params)
      .then((data) => setRecs(data?.results || []))
      .catch(() => {
        // Fall back to the graph recommender if the ml-service is down
        getRecommendations().then(setRecs).catch(() => setRecs([]));
      });
  }, [user, tab, mlStrategy, myFeed, allReviews]);

  const tabs = user
    ? [{ id: 'discover', label: 'Discover' }, { id: 'following', label: 'Following' }, { id: 'foryou', label: 'For You' }]
    : [{ id: 'discover', label: 'Discover' }];

  return (
    <div className="container" style={{ paddingTop: 32 }}>
      {toast && <Toast message={toast} onClose={() => setToast('')} />}
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontFamily: 'Playfair Display, serif', fontSize: 28, marginBottom: 4 }}>Literary Feed</h1>
        <p style={{ color: 'var(--text-muted)' }}>Federated book reviews from across the open web</p>
      </div>

      <div className="tabs">
        {tabs.map((t) => (
          <button key={t.id} className={`tab-btn ${tab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'discover' && (
        allReviews.length === 0
          ? <div className="empty-state"><div style={{ fontSize: 32 }}>📚</div><p>No reviews yet. Be the first!</p></div>
          : allReviews.map((r) => <ReviewCard key={r.id} review={r} onToast={setToast} />)
      )}

      {tab === 'following' && (
        myFeed.length === 0
          ? <div className="empty-state"><div style={{ fontSize: 32 }}>👥</div><p>Follow people to see their reviews here.</p></div>
          : myFeed.map((r) => <ReviewCard key={r.id} review={r} onToast={setToast} />)
      )}

      {tab === 'foryou' && (
        <>
          <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Ranking:</span>
            {['semantic', 'cross-encoder', 'linear', 'learned'].map((s) => (
              <button
                key={s}
                onClick={() => setMlStrategy(s)}
                className={`tab-btn ${mlStrategy === s ? 'active' : ''}`}
                style={{ padding: '4px 10px', fontSize: 12 }}
              >
                {s}
              </button>
            ))}
          </div>
          {recs.length === 0 ? (
            <div className="empty-state">
              <div style={{ fontSize: 32 }}>✨</div>
              <p>Loading personalised recommendations...</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 16 }}>
              {recs.map((b) => (
                <Link key={b.isbn} to={`/books/${b.isbn}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                  <div className="card" style={{ textAlign: 'center', padding: 16 }}>
                    <BookCover isbn={b.isbn} title={b.title} coverUrl={b.thumbnail || b.coverUrl} size="M" />
                    <div style={{ fontWeight: 600, marginTop: 10, fontSize: 13 }}>{b.title}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{b.author}</div>
                    <ReceptionBadges mentions={b.mentions_by_platform} score={b.reception_score} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
