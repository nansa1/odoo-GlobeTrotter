import { useEffect, useMemo, useState } from "react";
import {
  listCommunityPosts,
  createCommunityPost,
  deleteCommunityPost,
  toggleCommunityLike,
} from "../api/community";
import { useAuth } from "../context/AuthContext";
import { mediaUrl } from "../api/client";
import type { CommunityPost, CommunitySortBy } from "../types";
import Button from "../components/Button";
import Input from "../components/Input";
import Modal from "../components/Modal";
import Badge from "../components/Badge";
import Alert from "../components/Alert";
import clsx from "../components/clsx";

type GroupBy = "none" | "city" | "category";

const CATEGORY_LABELS: Record<string, string> = {
  story: "Trip Story",
  tip: "Tip",
  review: "Review",
  photo: "Photo Diary",
};

const CATEGORY_TONES: Record<string, "primary" | "success" | "neutral"> = {
  story: "primary",
  tip: "success",
  review: "neutral",
  photo: "neutral",
};

function initials(post: CommunityPost) {
  const { first_name, last_name, username } = post.author;
  if (first_name || last_name) {
    return `${first_name?.[0] ?? ""}${last_name?.[0] ?? ""}`.toUpperCase();
  }
  return username.slice(0, 2).toUpperCase();
}

function displayName(post: CommunityPost) {
  const { first_name, last_name, username } = post.author;
  const full = [first_name, last_name].filter(Boolean).join(" ");
  return full || username;
}

function timeAgo(iso: string) {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

function PostRow({
  post,
  isMine,
  onLike,
  onDelete,
}: {
  post: CommunityPost;
  isMine: boolean;
  onLike: (id: number) => void;
  onDelete: (id: number) => void;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-soft text-xs font-semibold text-primary">
        {post.author.photo_url ? (
          <img src={mediaUrl(post.author.photo_url)} alt="" className="h-full w-full object-cover" />
        ) : (
          initials(post)
        )}
      </div>

      <div className="min-w-0 flex-1 rounded-card border border-border bg-surface p-4 shadow-card transition-shadow hover:shadow-raised">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-bold text-ink">{post.title}</p>
            <p className="mt-0.5 text-xs text-ink-faint">
              {displayName(post)}
              {post.city && (
                <>
                  {" "}
                  · <span className="text-ink-muted">{post.city}{post.country ? `, ${post.country}` : ""}</span>
                </>
              )}
              {" "}· {timeAgo(post.created_at)}
            </p>
          </div>
          <Badge tone={CATEGORY_TONES[post.category] ?? "neutral"}>
            {CATEGORY_LABELS[post.category] ?? post.category}
          </Badge>
        </div>

        <p className="mt-2 whitespace-pre-line text-sm text-ink-muted">{post.body}</p>

        <div className="mt-3 flex items-center gap-4">
          <button
            onClick={() => onLike(post.id)}
            className={clsx(
              "inline-flex items-center gap-1.5 text-xs font-medium transition-colors",
              post.liked_by_me ? "text-primary" : "text-ink-faint hover:text-ink"
            )}
          >
            <span>{post.liked_by_me ? "❤️" : "🤍"}</span>
            {post.likes_count} {post.likes_count === 1 ? "like" : "likes"}
          </button>
          {isMine && (
            <button
              onClick={() => onDelete(post.id)}
              className="text-xs font-medium text-ink-faint hover:text-danger"
            >
              Delete
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function NewPostModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("");
  const [category, setCategory] = useState("story");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!title.trim() || !body.trim()) {
      setError("Give it a title and tell us a bit about it.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await createCommunityPost({
        title: title.trim(),
        body: body.trim(),
        city: city.trim() || undefined,
        country: country.trim() || undefined,
        category,
      });
      onCreated();
      onClose();
    } catch {
      setError("Couldn't publish your post -- try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Share your experience" onClose={onClose}>
      <div className="space-y-3">
        {error && <Alert>{error}</Alert>}
        <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="5 days in Goa without breaking the bank" />
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-ink">Your experience</label>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={5}
            placeholder="What did you do, what worked, what would you tell someone planning the same trip?"
            className="w-full rounded-control border border-border bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-faint focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Input label="City" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Goa" />
          <Input label="Country" value={country} onChange={(e) => setCountry(e.target.value)} placeholder="India" />
        </div>
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-ink">Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-control border border-border bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          >
            {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={submit} loading={saving}>Publish</Button>
        </div>
      </div>
    </Modal>
  );
}

export default function Community() {
  const { user } = useAuth();
  const [posts, setPosts] = useState<CommunityPost[] | null>(null);
  const [error, setError] = useState("");
  const [showNewPost, setShowNewPost] = useState(false);

  const [search, setSearch] = useState("");
  const [groupBy, setGroupBy] = useState<GroupBy>("none");
  const [category, setCategory] = useState<string>("");
  const [sortBy, setSortBy] = useState<CommunitySortBy>("newest");

  const load = () => {
    listCommunityPosts({ search: search || undefined, category: category || undefined, sort_by: sortBy })
      .then(setPosts)
      .catch(() => setError("Couldn't load the community feed"));
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    const t = setTimeout(load, search ? 300 : 0); // debounce free-text search only
    return () => clearTimeout(t);
  }, [search, category, sortBy]);

  const onLike = async (id: number) => {
    const result = await toggleCommunityLike(id);
    setPosts((prev) =>
      prev ? prev.map((p) => (p.id === id ? { ...p, liked_by_me: result.liked, likes_count: result.likes_count } : p)) : prev
    );
  };

  const onDelete = async (id: number) => {
    if (!confirm("Delete this post? This can't be undone.")) return;
    await deleteCommunityPost(id);
    setPosts((prev) => (prev ? prev.filter((p) => p.id !== id) : prev));
  };

  const groups = useMemo(() => {
    if (!posts) return [];
    if (groupBy === "none") return [{ label: null as string | null, posts }];

    const key = groupBy === "city" ? (p: CommunityPost) => p.city || "Unspecified" : (p: CommunityPost) => CATEGORY_LABELS[p.category] ?? p.category;
    const map = new Map<string, CommunityPost[]>();
    for (const p of posts) {
      const k = key(p);
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(p);
    }
    return Array.from(map.entries()).map(([label, groupPosts]) => ({ label, posts: groupPosts }));
  }, [posts, groupBy]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Community</h1>
          <p className="text-sm text-ink-faint">Trip stories, tips, and reviews from other travelers.</p>
        </div>
        <Button onClick={() => setShowNewPost(true)}>+ Share your story</Button>
      </div>

      {error && <Alert>{error}</Alert>}

      <div className="flex flex-wrap items-center gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search stories, tips, cities..."
          className="min-w-[220px] flex-1 rounded-control border border-border bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-faint focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
        />
        <select
          value={groupBy}
          onChange={(e) => setGroupBy(e.target.value as GroupBy)}
          className="rounded-control border border-border bg-surface px-3 py-2.5 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
        >
          <option value="none">Group by: None</option>
          <option value="city">Group by: City</option>
          <option value="category">Group by: Category</option>
        </select>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-control border border-border bg-surface px-3 py-2.5 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
        >
          <option value="">Filter: All categories</option>
          {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as CommunitySortBy)}
          className="rounded-control border border-border bg-surface px-3 py-2.5 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
        >
          <option value="newest">Sort by: Newest</option>
          <option value="oldest">Sort by: Oldest</option>
          <option value="popular">Sort by: Most popular</option>
        </select>
      </div>

      {posts === null ? (
        <p className="text-sm text-ink-faint">Loading...</p>
      ) : posts.length === 0 ? (
        <div className="rounded-card border border-dashed border-border p-8 text-center text-sm text-ink-faint">
          No posts match yet. Be the first to share something.
        </div>
      ) : (
        <div className="space-y-8">
          {groups.map((g) => (
            <div key={g.label ?? "all"} className="space-y-3">
              {g.label && (
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-faint">{g.label}</p>
              )}
              {g.posts.map((post) => (
                <PostRow
                  key={post.id}
                  post={post}
                  isMine={post.author.id === user?.id}
                  onLike={onLike}
                  onDelete={onDelete}
                />
              ))}
            </div>
          ))}
        </div>
      )}

      {showNewPost && <NewPostModal onClose={() => setShowNewPost(false)} onCreated={load} />}
    </div>
  );
}