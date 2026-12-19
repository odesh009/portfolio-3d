'use client';

import { useState, useEffect } from 'react';
import { db } from '@/lib/firebase.config';
import {
  collection,
  addDoc,
  query,
  orderBy,
  onSnapshot,
  serverTimestamp,
  Timestamp,
  doc,
  runTransaction,
} from 'firebase/firestore';

interface Comment {
  id: string;
  name: string;
  content: string;
  createdAt: Timestamp;
}

interface CommentsProps {
  slug: string;
  category?: 'tech' | 'farming';
}

export default function Comments({ slug }: CommentsProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [likes, setLikes] = useState(0);
  const [hasLiked, setHasLiked] = useState(false);
  const [isLiking, setIsLiking] = useState(false);

  const [name, setName] = useState('');
  const [content, setContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const liked = localStorage.getItem(`liked_${slug}`);
    if (liked) setHasLiked(true);

    if (!db) return;

    const q = query(
      collection(db, `posts/${slug}/comments`),
      orderBy('createdAt', 'desc')
    );

    const unsubscribeComments = onSnapshot(
      q,
      (snapshot) => {
        const newComments = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        })) as Comment[];
        setComments(newComments);
      },
      (err) => {
        console.error('Error fetching comments:', err);
      }
    );

    const likesRef = doc(db, 'posts', slug);
    const unsubscribeLikes = onSnapshot(likesRef, (snapshot) => {
      if (snapshot.exists()) {
        setLikes(snapshot.data().likes || 0);
      }
    });

    return () => {
      unsubscribeComments();
      unsubscribeLikes();
    };
  }, [slug]);

  const handleLike = async () => {
    if (isLiking || hasLiked || !db) return;

    setIsLiking(true);
    setLikes((prev) => prev + 1);
    setHasLiked(true);
    localStorage.setItem(`liked_${slug}`, 'true');

    try {
      const postRef = doc(db, 'posts', slug);
      await runTransaction(db, async (transaction) => {
        const postDoc = await transaction.get(postRef);
        if (!postDoc.exists()) {
          transaction.set(postRef, { likes: 1 });
        } else {
          const newLikes = (postDoc.data().likes || 0) + 1;
          transaction.update(postRef, { likes: newLikes });
        }
      });
    } catch (err) {
      console.error('Error updating likes:', err);
      setLikes((prev) => prev - 1);
      setHasLiked(false);
      localStorage.removeItem(`liked_${slug}`);
    } finally {
      setIsLiking(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !content.trim()) return;

    setIsSubmitting(true);
    setError(null);

    try {
      if (!db) throw new Error('Database not authenticated');

      await addDoc(collection(db, `posts/${slug}/comments`), {
        name,
        content,
        createdAt: serverTimestamp(),
      });

      setName('');
      setContent('');
    } catch (err) {
      console.error('Error adding comment:', err);
      setError('Failed to post comment. Please try again later.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatDate = (timestamp: Timestamp) => {
    if (!timestamp) return 'Just now';
    return new Date(timestamp.seconds * 1000).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const hasActivity = comments.length > 0 || likes > 0;

  const discussion = (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <p className="dossier-mono-label text-[var(--copper)]">NOTES</p>
          <h2 className="mt-2 text-[22px] font-medium tracking-[-0.015em] text-[var(--ink)]">
            Discussion
          </h2>
        </div>

        <button
          type="button"
          onClick={handleLike}
          disabled={hasLiked || isLiking}
          className={`inline-flex items-center gap-2.5 px-4 py-2 border font-mono text-[11px] uppercase tracking-[0.14em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)] ${
            hasLiked
              ? 'border-[var(--copper)] text-[var(--copper)] bg-[var(--copper-dim)]'
              : 'border-[var(--line)] text-[var(--ink-70)] hover:border-[var(--line-strong)] hover:text-[var(--ink)]'
          }`}
        >
          <span className="tabular-nums">{likes}</span>
          <span>{hasLiked ? 'Endorsed' : 'Endorse'}</span>
        </button>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mb-10 bg-[var(--surface)] border border-[var(--line)] rounded-[var(--radius-card)] p-5 sm:p-6 space-y-4"
      >
        <div>
          <label
            htmlFor="comment-name"
            className="block dossier-mono-label text-[var(--ink-50)] mb-2"
          >
            Name
          </label>
          <input
            type="text"
            id="comment-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-[var(--ground)] border border-[var(--line)] text-[15px] text-[var(--ink)] placeholder:text-[var(--ink-50)] focus:outline-none focus:border-[var(--copper)] focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)] transition-colors"
            placeholder="Your name"
            required
            disabled={isSubmitting}
          />
        </div>

        <div>
          <label
            htmlFor="comment-body"
            className="block dossier-mono-label text-[var(--ink-50)] mb-2"
          >
            Comment
          </label>
          <textarea
            id="comment-body"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-[var(--ground)] border border-[var(--line)] text-[15px] text-[var(--ink)] placeholder:text-[var(--ink-50)] focus:outline-none focus:border-[var(--copper)] focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)] transition-colors h-28 resize-y"
            placeholder="Share a note or counterpoint..."
            required
            disabled={isSubmitting}
          />
        </div>

        {error && (
          <p className="font-mono text-[12px] text-[var(--copper)]">{error}</p>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="px-5 py-2.5 border border-[var(--copper)] font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--ink)] hover:bg-[var(--copper)] hover:text-[var(--ground)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)]"
        >
          {isSubmitting ? 'Posting...' : 'Post note'}
        </button>
      </form>

      <div className="border-t border-[var(--line)]">
        {comments.map((comment) => (
          <div
            key={comment.id}
            className="py-5 border-b border-[var(--line)]"
          >
            <div className="flex items-center justify-between gap-4 mb-2">
              <h3 className="text-[15px] font-medium text-[var(--ink)]">
                {comment.name}
              </h3>
              <span className="dossier-mono-label text-[var(--ink-50)]">
                {formatDate(comment.createdAt)}
              </span>
            </div>
            <p className="text-[15px] leading-[1.6] text-[var(--ink-70)] whitespace-pre-wrap">
              {comment.content}
            </p>
          </div>
        ))}

      </div>
    </>
  );

  // With no notes or endorsements yet, keep the discussion available but
  // collapsed instead of showing an empty form and "no notes" state.
  if (!hasActivity) {
    return (
      <section className="mt-16 pt-10 border-t border-[var(--line)]">
        <details>
          <summary className="cursor-pointer list-none font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--ink-70)] transition-colors hover:text-[var(--copper)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]">
            Discussion — add a note or endorse ↓
          </summary>
          <div className="mt-8">{discussion}</div>
        </details>
      </section>
    );
  }

  return (
    <section className="mt-16 pt-10 border-t border-[var(--line)]">
      {discussion}
    </section>
  );
}
