import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ExternalLink,
  Link2,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  EverpagesStore,
  MemoryConnection,
  MemoryNodeType,
} from '../types/scrapbook';
import { NavSection } from './Sidebar';

interface MemoryConnectionsViewProps {
  store: EverpagesStore;
  onSaveConnections: (connections: MemoryConnection[]) => void;
  onOpenReader: (bookId: string, pageIndex?: number) => void;
  onNavigate: (section: NavSection) => void;
}

interface CatalogNode {
  type: MemoryNodeType;
  id: string;
  label: string;
  subtitle: string;
  bookId?: string;
  pageIndex?: number;
  navTarget?: NavSection;
}

const NODE_TYPE_COLORS: Record<MemoryNodeType, string> = {
  photo: '#A4524C',
  page: '#5B0435',
  person: '#633F34',
  location: '#EDA062',
  quote: '#8C3B4A',
  keepsake: '#B87643',
  letter: '#5B0435',
  'family-story': '#633F34',
  jar: '#A4524C',
};

const NODE_TYPE_LABELS: Record<MemoryNodeType, string> = {
  photo: 'Photograph',
  page: 'Scrapbook Page',
  person: 'Person',
  location: 'Location',
  quote: 'Spoken Quote',
  keepsake: 'Keepsake',
  letter: 'Future Letter',
  'family-story': 'Family Story',
  jar: 'Memory Jar',
};

export const MemoryConnectionsView: React.FC<MemoryConnectionsViewProps> = ({
  store,
  onSaveConnections,
  onOpenReader,
  onNavigate,
}) => {
  const [selectedNodeKey, setSelectedNodeKey] = useState<string | null>(null);
  const [searchFilter, setSearchFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const catalog = useMemo<CatalogNode[]>(() => {
    const nodes: CatalogNode[] = [];

    // Pages & Photos (non-private)
    store.books
      .filter((b) => b.privacy !== 'private')
      .forEach((book) => {
        book.pages
          .filter((pg) => pg.privacy !== 'private')
          .forEach((pg, pageIdx) => {
            nodes.push({
              type: 'page',
              id: `${book.id}::${pg.id}`,
              label: `${book.title} — ${pg.title}`,
              subtitle: `Scrapbook page · ${pg.elements.length} items`,
              bookId: book.id,
              pageIndex: pageIdx,
            });
            pg.elements
              .filter((el) => el.type === 'photo' && el.src)
              .forEach((el) => {
                nodes.push({
                  type: 'photo',
                  id: el.id,
                  label: el.caption || `Photo in ${pg.title}`,
                  subtitle: `${book.title}${el.dateText ? ` · ${el.dateText}` : ''}`,
                  bookId: book.id,
                  pageIndex: pageIdx,
                });
              });
          });
      });

    // Quotes (non-private)
    store.spokenQuotes
      .filter((q) => q.privacy !== 'private')
      .forEach((q) => {
        nodes.push({
          type: 'quote',
          id: q.id,
          label: `${q.speaker}: “${q.quote.slice(0, 44)}${q.quote.length > 44 ? '…' : ''}”`,
          subtitle: `Things People Said · ${q.dateISO}`,
          navTarget: 'quotes',
        });
      });

    // Keepsakes (non-private)
    store.keepsakes
      .filter((k) => k.privacy !== 'private')
      .forEach((k) => {
        nodes.push({
          type: 'keepsake',
          id: k.id,
          label: k.title,
          subtitle: `${k.category} · ${k.dateISO}`,
          navTarget: 'keepsakes',
        });
      });

    // Places
    store.memoryPlaces.forEach((pl) => {
      nodes.push({
        type: 'location',
        id: pl.id,
        label: pl.name,
        subtitle: `${pl.region} · ${pl.memories.length} memories`,
        navTarget: 'map',
      });
    });

    // Family Members & Stories
    store.familyMembers.forEach((fm) => {
      nodes.push({
        type: 'person',
        id: fm.id,
        label: fm.name,
        subtitle: fm.relationship,
        navTarget: 'family',
      });
      if (fm.stories.length > 0) {
        nodes.push({
          type: 'family-story',
          id: `${fm.id}::story`,
          label: `${fm.name}’s Story`,
          subtitle: fm.stories[0].slice(0, 50),
          navTarget: 'family',
        });
      }
    });

    // Future Letters
    store.futureLetters.forEach((fl) => {
      nodes.push({
        type: 'letter',
        id: fl.id,
        label: fl.title,
        subtitle: `To ${fl.recipientName} · Opens ${fl.openDateISO}`,
        navTarget: 'letters',
      });
    });

    // Memory Jar
    store.memoryJar.forEach((jn) => {
      nodes.push({
        type: 'jar',
        id: jn.id,
        label: jn.text.slice(0, 48) + (jn.text.length > 48 ? '…' : ''),
        subtitle: `Memory Jar · ${jn.category} · ${jn.dateISO}`,
        navTarget: 'jar',
      });
    });

    return nodes;
  }, [store]);

  const [fromKey, setFromKey] = useState('');
  const [toKey, setToKey] = useState('');
  const [note, setNote] = useState('');

  const openLinkModal = () => {
    setFromKey(catalog[0] ? `${catalog[0].type}::${catalog[0].id}` : '');
    setToKey(catalog[1] ? `${catalog[1].type}::${catalog[1].id}` : '');
    setNote('');
    setModalOpen(true);
  };

  const handleCreateConnection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fromKey || !toKey || fromKey === toKey) return;
    const fromNode = catalog.find((n) => `${n.type}::${n.id}` === fromKey);
    const toNode = catalog.find((n) => `${n.type}::${n.id}` === toKey);
    if (!fromNode || !toNode) return;

    const created: MemoryConnection = {
      id: `mc_${Date.now()}`,
      fromType: fromNode.type,
      fromId: fromNode.id,
      fromLabel: fromNode.label,
      toType: toNode.type,
      toId: toNode.id,
      toLabel: toNode.label,
      note: note.trim() || undefined,
      createdAt: new Date().toISOString(),
    };
    onSaveConnections([created, ...store.memoryConnections]);
    setModalOpen(false);
  };

  const handleDeleteConnection = (id: string) => {
    onSaveConnections(store.memoryConnections.filter((c) => c.id !== id));
  };

  const filteredConnections = useMemo(() => {
    const q = searchFilter.trim().toLowerCase();
    return store.memoryConnections.filter((conn) => {
      if (selectedNodeKey) {
        const matchFrom = `${conn.fromType}::${conn.fromId}` === selectedNodeKey;
        const matchTo = `${conn.toType}::${conn.toId}` === selectedNodeKey;
        if (!matchFrom && !matchTo) return false;
      }
      if (!q) return true;
      return (
        conn.fromLabel.toLowerCase().includes(q) ||
        conn.toLabel.toLowerCase().includes(q) ||
        (conn.note ?? '').toLowerCase().includes(q)
      );
    });
  }, [store.memoryConnections, selectedNodeKey, searchFilter]);

  // Unique connected nodes for interactive SVG web visualization
  const webNodes = useMemo(() => {
    const map = new Map<string, { key: string; type: MemoryNodeType; id: string; label: string }>();
    store.memoryConnections.forEach((c) => {
      const k1 = `${c.fromType}::${c.fromId}`;
      const k2 = `${c.toType}::${c.toId}`;
      if (!map.has(k1)) map.set(k1, { key: k1, type: c.fromType, id: c.fromId, label: c.fromLabel });
      if (!map.has(k2)) map.set(k2, { key: k2, type: c.toType, id: c.toId, label: c.toLabel });
    });
    const list = Array.from(map.values());
    const cx = 360;
    const cy = 175;
    const rx = 250;
    const ry = 122;
    return list.map((node, idx) => {
      const angle = (idx / Math.max(1, list.length)) * Math.PI * 2 - Math.PI / 2;
      return {
        ...node,
        x: cx + Math.cos(angle) * rx,
        y: cy + Math.sin(angle) * ry,
      };
    });
  }, [store.memoryConnections]);

  const handleOpenNode = (type: MemoryNodeType, id: string) => {
    const match = catalog.find((n) => n.type === type && n.id === id);
    if (match?.bookId !== undefined) {
      onOpenReader(match.bookId, match.pageIndex ?? 0);
      return;
    }
    if (match?.navTarget) {
      onNavigate(match.navTarget);
      return;
    }
    if (type === 'quote') onNavigate('quotes');
    else if (type === 'keepsake') onNavigate('keepsakes');
    else if (type === 'letter') onNavigate('letters');
    else if (type === 'jar') onNavigate('jar');
    else if (type === 'location') onNavigate('map');
    else if (type === 'person' || type === 'family-story') onNavigate('family');
    else onNavigate('books');
  };

  return (
    <div className="flex-1 min-h-screen pb-24 md:pb-12 px-5 sm:px-8 lg:px-12 py-8 max-w-6xl mx-auto w-full space-y-6">
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#633F34]/18">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-wide text-[#A4524C]">
            Woven Threads · Photos, People, Quotes & Places
          </p>
          <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#5B0435] mt-1 tracking-tight">
            Memory Connections
          </h1>
          <p className="text-sm text-[#633F34] mt-1.5 leading-relaxed">
            Connect related pieces of your archive—link a concert ticket to the photograph taken that night, or tie a spoken quote directly to Grandma’s chapter.
          </p>
        </div>

        <button
          type="button"
          onClick={openLinkModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#5B0435] text-[#FBF4EC] text-sm font-medium rounded-xl hover:bg-[#720A45] transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span>Link Two Memories</span>
        </button>
      </header>

      {/* Interactive Thread Web Canvas */}
      {webNodes.length > 0 && (
        <section className="bg-[#FBF4EC] border border-[#633F34]/22 rounded-2xl p-4 sm:p-5 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-serif-display text-lg font-semibold text-[#5B0435]">
                Interactive Memory Web
              </h2>
              <p className="text-xs text-[#633F34]">
                Click any node to filter its connected threads, or double-click to open that memory.
              </p>
            </div>
            {selectedNodeKey && (
              <button
                type="button"
                onClick={() => setSelectedNodeKey(null)}
                className="px-3 py-1 bg-[#F5E6D4] text-[#5B0435] text-xs font-medium rounded-lg cursor-pointer"
              >
                Show All Threads
              </button>
            )}
          </div>

          <div className="w-full overflow-x-auto bg-[#F5E6D4]/55 border border-[#633F34]/15 rounded-xl p-2">
            <svg viewBox="0 0 720 350" className="w-full min-w-[540px] h-72 select-none">
              {/* Connection lines */}
              {store.memoryConnections.map((conn) => {
                const n1 = webNodes.find((n) => n.key === `${conn.fromType}::${conn.fromId}`);
                const n2 = webNodes.find((n) => n.key === `${conn.toType}::${conn.toId}`);
                if (!n1 || !n2) return null;
                const isDimmed =
                  selectedNodeKey &&
                  selectedNodeKey !== n1.key &&
                  selectedNodeKey !== n2.key;
                return (
                  <g key={conn.id} opacity={isDimmed ? 0.18 : 0.85}>
                    <line
                      x1={n1.x}
                      y1={n1.y}
                      x2={n2.x}
                      y2={n2.y}
                      stroke="#A4524C"
                      strokeWidth="2.2"
                      strokeDasharray="5 4"
                    />
                  </g>
                );
              })}

              {/* Interactive Nodes */}
              {webNodes.map((node) => {
                const isSelected = selectedNodeKey === node.key;
                const fill = NODE_TYPE_COLORS[node.type];
                const short =
                  node.label.length > 26 ? `${node.label.slice(0, 25)}…` : node.label;
                return (
                  <g
                    key={node.key}
                    onClick={() =>
                      setSelectedNodeKey((prev) => (prev === node.key ? null : node.key))
                    }
                    onDoubleClick={() => handleOpenNode(node.type, node.id)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={isSelected ? 15 : 11}
                      fill={fill}
                      stroke="#FBF4EC"
                      strokeWidth="3"
                    />
                    <rect
                      x={node.x - 74}
                      y={node.y + 16}
                      width="148"
                      height="22"
                      rx="6"
                      fill={isSelected ? '#5B0435' : '#FBF4EC'}
                      stroke={fill}
                      strokeWidth="1"
                    />
                    <text
                      x={node.x}
                      y={node.y + 30}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="600"
                      fill={isSelected ? '#FBF4EC' : '#3B231E'}
                    >
                      {short}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </section>
      )}

      {/* Search & Connections List */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#633F34]/70 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            placeholder="Search connected memories..."
            className="pl-9 pr-4 py-1.5 text-sm bg-[#FBF4EC] border border-[#633F34]/25 rounded-lg text-[#633F34] focus:outline-none focus:border-[#5B0435] w-64"
          />
        </div>
        <p className="text-xs text-[#633F34] tabular-nums">
          {filteredConnections.length} {filteredConnections.length === 1 ? 'connection' : 'connections'}
        </p>
      </div>

      {filteredConnections.length === 0 ? (
        <div className="bg-[#FBF4EC] border border-[#633F34]/20 rounded-2xl p-12 text-center max-w-lg mx-auto">
          <Link2 className="w-9 h-9 text-[#A4524C] mx-auto mb-3" />
          <h2 className="font-serif-display text-xl font-semibold text-[#5B0435]">
            No connections match yet
          </h2>
          <p className="text-sm text-[#633F34] mt-1.5 mb-5">
            Tie together a keepsake, photograph, spoken quote, person, or place so their shared story never drifts apart.
          </p>
          <button
            type="button"
            onClick={openLinkModal}
            className="px-4 py-2 bg-[#5B0435] text-[#FBF4EC] text-xs font-medium rounded-lg cursor-pointer"
          >
            Create Connection
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredConnections.map((conn) => (
            <article
              key={conn.id}
              className="bg-[#FBF4EC] border border-[#633F34]/22 rounded-xl p-4 shadow-xs flex flex-col justify-between gap-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => handleOpenNode(conn.fromType, conn.fromId)}
                  className="flex-1 text-left p-2.5 rounded-lg bg-[#F5E6D4]/75 hover:bg-[#EDA062]/30 border border-[#633F34]/15 cursor-pointer transition-colors"
                >
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-[#A4524C]">
                    {NODE_TYPE_LABELS[conn.fromType]}
                  </div>
                  <div className="text-xs font-semibold text-[#5B0435] mt-0.5 flex items-center justify-between gap-1">
                    <span className="truncate">{conn.fromLabel}</span>
                    <ExternalLink className="w-3 h-3 shrink-0 opacity-70" />
                  </div>
                </button>

                <ArrowRight className="w-4 h-4 text-[#A4524C] shrink-0 mx-auto" />

                <button
                  type="button"
                  onClick={() => handleOpenNode(conn.toType, conn.toId)}
                  className="flex-1 text-left p-2.5 rounded-lg bg-[#F5E6D4]/75 hover:bg-[#EDA062]/30 border border-[#633F34]/15 cursor-pointer transition-colors"
                >
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-[#A4524C]">
                    {NODE_TYPE_LABELS[conn.toType]}
                  </div>
                  <div className="text-xs font-semibold text-[#5B0435] mt-0.5 flex items-center justify-between gap-1">
                    <span className="truncate">{conn.toLabel}</span>
                    <ExternalLink className="w-3 h-3 shrink-0 opacity-70" />
                  </div>
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 text-xs text-[#633F34] pt-2 border-t border-[#633F34]/12">
                <span className="italic truncate">
                  {conn.note || 'Linked memories'}
                </span>
                <button
                  type="button"
                  onClick={() => handleDeleteConnection(conn.id)}
                  title="Remove connection"
                  className="p-1 text-[#A4524C] hover:bg-[#A4524C]/15 rounded cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Link Two Memories Modal */}
      {modalOpen && (
        <div
          onClick={() => setModalOpen(false)}
          className="fixed inset-0 z-50 bg-[#5B0435]/35 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FBF4EC] border border-[#633F34]/25 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#633F34]/15">
              <h2 className="font-serif-display text-2xl font-semibold text-[#5B0435]">
                Connect Two Memories
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-[#633F34] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateConnection} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#633F34] mb-1">
                  First Memory
                </label>
                <select
                  value={fromKey}
                  onChange={(e) => setFromKey(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-xs"
                >
                  {catalog.map((node) => (
                    <option key={`from-${node.type}::${node.id}`} value={`${node.type}::${node.id}`}>
                      [{NODE_TYPE_LABELS[node.type]}] {node.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#633F34] mb-1">
                  Connected Memory
                </label>
                <select
                  value={toKey}
                  onChange={(e) => setToKey(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-xs"
                >
                  {catalog.map((node) => (
                    <option key={`to-${node.type}::${node.id}`} value={`${node.type}::${node.id}`}>
                      [{NODE_TYPE_LABELS[node.type]}] {node.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#633F34] mb-1">
                  How are they connected? (optional)
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g., Taken the same afternoon on Cornwall cliffs"
                  className="w-full px-3 py-2 bg-white border border-[#633F34]/25 rounded-lg text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#633F34]/15">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-3.5 py-2 text-xs text-[#633F34] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!fromKey || !toKey || fromKey === toKey}
                  className="px-4 py-2 bg-[#5B0435] text-[#FBF4EC] text-xs font-medium rounded-lg disabled:opacity-40 cursor-pointer"
                >
                  Save Connection
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
