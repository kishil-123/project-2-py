import { useState, useMemo } from 'react';
import CampaignCard from '../components/CampaignCard';
import { categories } from '../data/campaigns';
import { useCampaigns } from '../context/CampaignContext';
import './Campaigns.css';

export default function Campaigns() {
  const { campaigns } = useCampaigns();
  const [activeCategory, setActiveCategory] = useState('All');
  const [search, setSearch]                 = useState('');
  const [sortBy, setSortBy]                 = useState('trending');

  const filtered = useMemo(() => {
    let list = campaigns;
    if (activeCategory !== 'All') list = list.filter((c) => c.category === activeCategory);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (c) =>
          c.title.toLowerCase().includes(q) ||
          c.location.toLowerCase().includes(q) ||
          c.description.toLowerCase().includes(q)
      );
    }
    if (sortBy === 'trending')  list = [...list].sort((a, b) => b.donors - a.donors);
    if (sortBy === 'newest')    list = [...list].sort((a, b) => b.id - a.id);
    if (sortBy === 'ending')    list = [...list].sort((a, b) => a.daysLeft - b.daysLeft);
    if (sortBy === 'funded')    list = [...list].sort((a, b) => (b.raised / b.goal) - (a.raised / a.goal));
    return list;
  }, [activeCategory, search, sortBy]);

  return (
    <main className="campaigns-page">
      <div className="container">
        {/* Header */}
        <div className="campaigns-header fade-up">
          <div>
            <p className="section-eyebrow">All campaigns</p>
            <h1 className="section-title">Find a cause to support</h1>
          </div>
          <p className="campaigns-count">{filtered.length} campaign{filtered.length !== 1 ? 's' : ''} found</p>
        </div>

        {/* Filters */}
        <div className="filters-bar">
          <div className="search-wrap">
            <input
              type="text"
              placeholder="Search campaigns, locations…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="search-input"
            />
          </div>

          <div className="category-chips">
            {categories.map((cat) => (
              <button
                key={cat}
                className={`chip ${activeCategory === cat ? 'chip-active' : ''}`}
                onClick={() => setActiveCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="sort-select"
          >
            <option value="trending">Most donors</option>
            <option value="funded">Most funded</option>
            <option value="newest">Newest</option>
            <option value="ending">Ending soon</option>
          </select>
        </div>

        {/* Results */}
        {filtered.length > 0 ? (
          <div className="campaigns-grid">
            {filtered.map((c) => (
              <CampaignCard key={c.id} campaign={c} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            {campaigns.length === 0 ? (
              <>
                <h3>No campaigns yet.</h3>
                <p>Check back soon — new campaigns from verified organizations will appear here.</p>
              </>
            ) : (
              <>
                <h3>No campaigns match your search.</h3>
                <p>Try a different keyword or category.</p>
              </>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
