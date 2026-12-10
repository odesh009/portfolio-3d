'use client';

import { useState, useEffect } from 'react';
import { db } from '@/lib/firebase.config';
import { collection, addDoc, query, orderBy, onSnapshot, serverTimestamp, Timestamp, doc, runTransaction } from 'firebase/firestore';
import { motion, AnimatePresence } from 'framer-motion';

interface Comment {
  id: string;
  name: string;
  content: string;
  createdAt: Timestamp;
}

interface CommentsProps {
  slug: string;
  category: 'tech' | 'farming';
}

export default function Comments({ slug, category }: CommentsProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [likes, setLikes] = useState(0);
  const [hasLiked, setHasLiked] = useState(false);
  const [isLiking, setIsLiking] = useState(false);

  const [name, setName] = useState('');
  const [content, setContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isTech = category === 'tech';
  const accentColor = isTech ? 'text-tech-blue-600' : 'text-emerald-700';
  const buttonBg = isTech ? 'bg-tech-blue-500 hover:bg-tech-blue-600' : 'bg-emerald-600 hover:bg-emerald-700';
  const borderColor = isTech ? 'focus:border-tech-blue-500' : 'focus:border-emerald-500';

  useEffect(() => {
    // Check local storage for like status
    const liked = localStorage.getItem(`liked_${slug}`);
    if (liked) setHasLiked(true);

    if (!db) return;

    // Listen to comments
    const q = query(
      collection(db, `posts/${slug}/comments`),
      orderBy('createdAt', 'desc')
    );

    const unsubscribeComments = onSnapshot(q, (snapshot) => {
      const newComments = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Comment[];
      setComments(newComments);
    }, (err) => {
      console.error("Error fetching comments:", err);
    });

    // Listen to likes
    const likesRef = doc(db, 'posts', slug);
    const unsubscribeLikes = onSnapshot(likesRef, (doc) => {
      if (doc.exists()) {
        setLikes(doc.data().likes || 0);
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
    // Optimistic update
    setLikes(prev => prev + 1);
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
      console.error("Error updating likes:", err);
      // Revert if failed
      setLikes(prev => prev - 1);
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
      if (!db) throw new Error("Database not authenticated");

      await addDoc(collection(db, `posts/${slug}/comments`), {
        name,
        content,
        createdAt: serverTimestamp(),
      });

      setName('');
      setContent('');
    } catch (err) {
      console.error("Error adding comment:", err);
      setError("Failed to post comment. Please try again later.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatDate = (timestamp: Timestamp) => {
    if (!timestamp) return 'Just now';
    return new Date(timestamp.seconds * 1000).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  return (
    <section className="mt-16 pt-12 border-t border-slate-200">
      <div className="flex items-center justify-between mb-8">
        <h2 className={`text-2xl font-bold font-sans ${accentColor}`}>
          Thoughts & Discussion
        </h2>

        {/* Like Button */}
        <button
          onClick={handleLike}
          disabled={hasLiked || isLiking}
          className={`flex items-center gap-2 px-4 py-2 rounded-full transition-all border ${
            hasLiked 
              ? 'bg-rose-50 border-rose-200 text-rose-600' 
              : 'bg-white border-slate-200 text-slate-600 hover:border-rose-200 hover:text-rose-500 hover:bg-rose-50'
          }`}
        >
          <span className={`text-xl transform transition-transform ${hasLiked ? 'scale-110' : ''}`}>
            {hasLiked ? '❤️' : '🤍'}
          </span>
          <span className="font-semibold font-sans">{likes}</span>
          <span className="text-sm font-medium hidden sm:inline">{hasLiked ? 'Liked!' : 'Like this post'}</span>
        </button>
      </div>

      {/* Comment Form */}
      <form onSubmit={handleSubmit} className="mb-12 bg-white/50 p-6 rounded-xl border border-slate-200">
        <div className="mb-4">
          <label htmlFor="name" className="block text-sm font-medium text-slate-700 mb-1">
            Name
          </label>
          <input
            type="text"
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={`w-full px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-opacity-50 outline-none transition-all ${borderColor} ${
              isTech ? 'focus:ring-tech-blue-200' : 'focus:ring-emerald-200'
            }`}
            placeholder="Your name"
            required
            disabled={isSubmitting}
          />
        </div>
        <div className="mb-4">
          <label htmlFor="comment" className="block text-sm font-medium text-slate-700 mb-1">
            Comment
          </label>
          <textarea
            id="comment"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className={`w-full px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-opacity-50 outline-none transition-all h-32 resize-y ${borderColor} ${
              isTech ? 'focus:ring-tech-blue-200' : 'focus:ring-emerald-200'
            }`}
            placeholder="Share your thoughts..."
            required
            disabled={isSubmitting}
          />
        </div>
        
        {error && (
          <div className="mb-4 text-red-500 text-sm">{error}</div>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className={`px-6 py-2 rounded-full text-white font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${buttonBg}`}
        >
          {isSubmitting ? 'Posting...' : 'Post Comment'}
        </button>
      </form>

      {/* Comments List */}
      <div className="space-y-6">
        <AnimatePresence>
          {comments.map((comment) => (
            <motion.div
              key={comment.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="bg-white/80 p-6 rounded-xl border border-slate-200/60 shadow-sm"
            >
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-bold text-slate-800">{comment.name}</h3>
                <span className="text-xs text-slate-500">{formatDate(comment.createdAt)}</span>
              </div>
              <p className="text-slate-600 leading-relaxed whitespace-pre-wrap">{comment.content}</p>
            </motion.div>
          ))}
        </AnimatePresence>
        
        {comments.length === 0 && (
          <p className="text-center text-slate-500 italic py-8">
            No comments yet. Be the first to share your thoughts!
          </p>
        )}
      </div>
    </section>
  );
}
