'use client';

import { useState, useEffect, useCallback } from 'react'; // Added useCallback
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

export default function RecipeDetailPage() {
    const { id } = useParams();
    const router = useRouter();

    const [loading, setLoading] = useState(true);
    const [recipe, setRecipe] = useState<any>(null);
    const [currentUser, setCurrentUser] = useState<any>(null);

    // Like State
    const [likesCount, setLikesCount] = useState(0);
    const [isLiked, setIsLiked] = useState(false);
    const [likeLoading, setLikeLoading] = useState(false);

    // Comment State
    const [comments, setComments] = useState<any[]>([]);
    const [newComment, setNewComment] = useState('');
    const [commentLoading, setCommentLoading] = useState(false);
    const [missingTableError, setMissingTableError] = useState(false);

    // Fetch Data
    const fetchData = useCallback(async () => { // Wrapped in useCallback
        try {
            const { data: { user } } = await supabase.auth.getUser();
            setCurrentUser(user);

            // Fetch Recipe
            const { data: recipeData, error: recipeError } = await supabase
                .from('recipes')
                .select('*')
                .eq('id', id)
                .single();

            if (recipeError) throw recipeError;
            setRecipe(recipeData);

            // Fetch Likes Count
            const { count } = await supabase
                .from('likes')
                .select('*', { count: 'exact', head: true })
                .eq('recipe_id', id);
            setLikesCount(count || 0);

            // Check if User Liked
            if (user) {
                const { data: likeData } = await supabase
                    .from('likes')
                    .select('id')
                    .eq('recipe_id', id)
                    .eq('user_id', user.id)
                    .single();
                setIsLiked(!!likeData);
            }

            // Fetch Comments
            const { data: commentsData } = await supabase
                .from('comments')
                .select('*, user:user_id (email)') // We need a way to show who commented. 
                // Note: Supabase auth.users isn't directly joinable unless exposed. 
                // We usually use a public profiles table. 
                // FOR NOW: We will fetch comments and maybe show a placeholder or email if available in a view. 
                // Limitation: Standard Supabase doesn't let you join auth.users easily from client.
                // Workaround: We will just show "User" or use metadata if we had a profiles table. 
                // Let's just fetch everything and handle display gracefully.
                .eq('recipe_id', id)
                .order('created_at', { ascending: true });

            setComments(commentsData || []);

        } catch (error) {
            console.error('Error fetching data:', error);
            // router.push('/dashboard'); // Optional: redirect on error
        } finally {
            setLoading(false);
        }
    }, [id]); // Dependency array for useCallback

    useEffect(() => {
        fetchData();
    }, [fetchData]); // Dependency array for useEffect

    // Handle Like/Unlike
    const handleToggleLike = async () => {
        if (!currentUser) return; // Add login prompt/redirect
        setLikeLoading(true);

        try {
            if (isLiked) {
                await supabase
                    .from('likes')
                    .delete()
                    .eq('recipe_id', id)
                    .eq('user_id', currentUser.id);
                setLikesCount(prev => prev - 1);
                setIsLiked(false);
            } else {
                await supabase
                    .from('likes')
                    .insert([{ recipe_id: id, user_id: currentUser.id }]);
                setLikesCount(prev => prev + 1);
                setIsLiked(true);
            }
        } catch (error) {
            console.error('Error toggling like:', error);
        } finally {
            setLikeLoading(false);
        }
    };

    // Handle Add Comment
    const handleAddComment = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!currentUser || !newComment.trim()) return;
        setCommentLoading(true);

        try {
            const { data, error } = await supabase
                .from('comments')
                .insert([{
                    recipe_id: id,
                    user_id: currentUser.id,
                    content: newComment.trim()
                }])
                .select()
                .single();

            if (error) throw error;

            setComments([...comments, { ...data, user_email: currentUser.email }]); // Optimistic update / simplified
            setNewComment('');
            fetchData(); // Refresh to get proper data if needed
        } catch (error: any) {
            console.error('Error adding comment:', JSON.stringify(error, null, 2));
            if (error?.code === 'PGRST205') {
                setMissingTableError(true);
            } else {
                alert('Failed to post comment. Please try again.');
            }
        } finally {
            setCommentLoading(false);
        }
    };

    // Handle Delete Recipe
    const handleDelete = async () => {
        if (!confirm('Are you sure you want to delete this recipe? This action cannot be undone.')) return;
        setLoading(true);

        try {
            const { error } = await supabase
                .from('recipes')
                .delete()
                .eq('id', id);

            if (error) throw error;
            router.push('/dashboard');
        } catch (error) {
            console.error('Error deleting recipe:', error);
            alert('Failed to delete recipe');
            setLoading(false);
        }
    };

    const handleDeleteComment = async (commentId: string) => {
        try {
            await supabase.from('comments').delete().eq('id', commentId);
            setComments(comments.filter(c => c.id !== commentId));
        } catch (error) {
            console.error('Error deleting comment:', error);
        }
    };

    const isOwner = currentUser && recipe && currentUser.id === recipe.user_id;

    if (loading) {
        return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
    }

    if (!recipe) {
        return <div className="min-h-screen flex items-center justify-center">Recipe not found</div>;
    }

    return (
        <div className="min-h-screen bg-slate-50">
            <nav className="bg-white shadow-sm border-b border-slate-200 px-4 py-4">
                <div className="max-w-7xl mx-auto flex justify-between items-center">
                    <Link href="/dashboard" className="text-xl font-bold text-slate-900">
                        Recipe Platform
                    </Link>
                    <Link href="/dashboard" className="text-sm font-medium text-slate-600 hover:text-slate-900">
                        Back to Dashboard
                    </Link>
                </div>
            </nav>

            <main className="max-w-4xl mx-auto px-4 py-8">
                {/* Recipe Header */}
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden mb-8">
                    {recipe.image_url ? (
                        <div className="h-64 md:h-96 relative">
                            <img src={recipe.image_url} alt={recipe.title} className="w-full h-full object-cover" />
                        </div>
                    ) : (
                        <div className="h-48 bg-slate-200 flex items-center justify-center text-slate-400">
                            No Image Available
                        </div>
                    )}

                    <div className="p-8">
                        <div className="flex justify-between items-start mb-4">
                            <h1 className="text-3xl font-bold text-slate-900">{recipe.title}</h1>
                            {isOwner && (
                                <div className="flex gap-2">
                                    <Link
                                        href={`/recipes/${id}/edit`}
                                        className="px-4 py-2 text-sm bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors"
                                    >
                                        Edit
                                    </Link>
                                    <button
                                        onClick={handleDelete}
                                        disabled={loading}
                                        className="px-4 py-2 text-sm bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors"
                                    >
                                        Delete
                                    </button>
                                </div>
                            )}
                        </div>

                        <p className="text-slate-600 text-lg mb-6">{recipe.description}</p>

                        <div className="flex items-center gap-6 text-sm text-slate-500 mb-8 border-t border-slate-100 pt-6">
                            <div className="flex items-center gap-2">
                                <span>⏱</span>
                                <span>{recipe.cooking_time} {typeof recipe.cooking_time === 'number' ? 'mins' : ''}</span>
                            </div>
                            {recipe.category && (
                                <div className="flex items-center gap-2 px-3 py-1 bg-blue-50 text-blue-700 rounded-full">
                                    <span>🏷️</span>
                                    <span className="font-medium">{recipe.category}</span>
                                </div>
                            )}
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={handleToggleLike}
                                    disabled={likeLoading || !currentUser}
                                    className={`flex items-center gap-1 px-3 py-1.5 rounded-full transition-colors ${isLiked ? 'bg-pink-100 text-pink-600' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                        }`}
                                >
                                    <span>{isLiked ? '❤️' : '🤍'}</span>
                                    <span className="font-medium">{likesCount} Likes</span>
                                </button>
                            </div>
                        </div>

                        <div className="grid md:grid-cols-2 gap-8">
                            <div>
                                <h3 className="text-xl font-bold text-slate-900 mb-4">Ingredients</h3>
                                <ul className="space-y-2">
                                    {(Array.isArray(recipe.ingredients) ? recipe.ingredients : (typeof recipe.ingredients === 'string' ? recipe.ingredients.split('\n') : [])).map((line: string, i: number) => (
                                        <li key={i} className="flex gap-3 text-slate-700">
                                            <span className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-2 shrink-0" />
                                            {line}
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <div>
                                <h3 className="text-xl font-bold text-slate-900 mb-4">Instructions</h3>
                                <div className="space-y-4 text-slate-700 leading-relaxed">
                                    {(Array.isArray(recipe.instructions) ? recipe.instructions : (typeof recipe.instructions === 'string' ? recipe.instructions.split('\n') : [])).map((step: string, i: number) => (
                                        <div key={i} className="flex gap-3">
                                            <span className="font-bold text-slate-400 shrink-0">{i + 1}.</span>
                                            <p>{step}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Comments Section */}
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
                    <h2 className="text-2xl font-bold text-slate-900 mb-6">Comments ({comments.length})</h2>

                    {missingTableError ? (
                        <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 mb-8 text-left">
                            <h3 className="text-lg font-bold text-amber-800 mb-2">⚠️ Database Setup Required</h3>
                            <p className="text-amber-700 mb-4 text-sm">
                                The <code>comments</code> table is missing. Run this SQL in your <a href="https://supabase.com/dashboard/project/_/sql" target="_blank" className="underline font-bold">Supabase SQL Editor</a>:
                            </p>
                            <div className="bg-slate-900 rounded-lg p-3 mb-4 overflow-x-auto relative group">
                                <button
                                    onClick={() => {
                                        navigator.clipboard.writeText(`create table if not exists public.likes (id uuid default gen_random_uuid() primary key, recipe_id uuid references public.recipes on delete cascade not null, user_id uuid references auth.users not null, created_at timestamp with time zone default timezone('utc'::text, now()) not null, unique(recipe_id, user_id));
alter table public.likes enable row level security;
create policy "Likes are viewable by everyone." on public.likes for select using (true);
create policy "Authenticated users can insert likes." on public.likes for insert with check (auth.uid() = user_id);
create policy "Users can delete their own likes." on public.likes for delete using (auth.uid() = user_id);

create table if not exists public.comments (id uuid default gen_random_uuid() primary key, recipe_id uuid references public.recipes on delete cascade not null, user_id uuid references auth.users not null, content text not null, created_at timestamp with time zone default timezone('utc'::text, now()) not null);
alter table public.comments enable row level security;
create policy "Comments are viewable by everyone." on public.comments for select using (true);
create policy "Authenticated users can insert comments." on public.comments for insert with check (auth.uid() = user_id);
create policy "Users can delete their own comments." on public.comments for delete using (auth.uid() = user_id);
create policy "Recipe owners can delete comments on their recipes." on public.comments for delete using (exists (select 1 from public.recipes where public.recipes.id = public.comments.recipe_id and public.recipes.user_id = auth.uid()));`);
                                        alert('SQL copied!');
                                    }}
                                    className="absolute top-2 right-2 px-2 py-1 bg-white/10 hover:bg-white/20 text-white rounded text-xs transition-colors"
                                >
                                    Copy
                                </button>
                                <pre className="text-xs text-amber-100 font-mono whitespace-pre-wrap">
                                    {`-- Run in Supabase SQL Editor to fix missing tables:

create table if not exists public.likes (
  id uuid default gen_random_uuid() primary key,
  recipe_id uuid references public.recipes on delete cascade not null,
  user_id uuid references auth.users not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(recipe_id, user_id)
);
alter table public.likes enable row level security;
create policy "Likes are viewable by everyone." on public.likes for select using (true);
create policy "Authenticated users can insert likes." on public.likes for insert with check (auth.uid() = user_id);
create policy "Users can delete their own likes." on public.likes for delete using (auth.uid() = user_id);

create table if not exists public.comments (
  id uuid default gen_random_uuid() primary key,
  recipe_id uuid references public.recipes on delete cascade not null,
  user_id uuid references auth.users not null,
  content text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);
alter table public.comments enable row level security;
create policy "Comments are viewable by everyone." on public.comments for select using (true);
create policy "Authenticated users can insert comments." on public.comments for insert with check (auth.uid() = user_id);
create policy "Users can delete their own comments." on public.comments for delete using (auth.uid() = user_id);
create policy "Recipe owners can delete comments on their recipes." on public.comments for delete using (exists (select 1 from public.recipes where public.recipes.id = public.comments.recipe_id and public.recipes.user_id = auth.uid()));`}
                                </pre>
                            </div>
                            <button
                                onClick={() => setMissingTableError(false)}
                                className="text-xs text-amber-700 hover:underline"
                            >
                                Dismiss
                            </button>
                        </div>
                    ) : (currentUser ? (
                        <form onSubmit={handleAddComment} className="mb-8">
                            <textarea
                                value={newComment}
                                onChange={(e) => setNewComment(e.target.value)}
                                placeholder="Share your thoughts..."
                                className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors mb-3 text-slate-900"
                                rows={3}
                                required
                            />
                            <div className="flex justify-end">
                                <button
                                    type="submit"
                                    disabled={commentLoading}
                                    className="px-6 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                                >
                                    {commentLoading ? 'Posting...' : 'Post Comment'}
                                </button>
                            </div>
                        </form>
                    ) : (
                        <div className="mb-8 p-4 bg-slate-50 rounded-lg text-center">
                            <Link href="/signin" className="text-blue-600 hover:underline">Sign in</Link> to leave a comment.
                        </div>
                    ))}

                    <div className="space-y-6">
                        {comments.map((comment) => (
                            <div key={comment.id} className="flex gap-4 p-4 rounded-xl bg-slate-50 border border-slate-100">
                                <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold shrink-0">
                                    {/* Fallback avatar */}
                                    ?
                                </div>
                                <div className="flex-1">
                                    <div className="flex justify-between items-start mb-1">
                                        <span className="font-medium text-slate-900">
                                            {/* We don't have joined user capability easily without public profiles table, showing vague ID or 'User' */}
                                            User {comment.user_id.slice(0, 4)}...
                                        </span>
                                        <span className="text-xs text-slate-500">
                                            {new Date(comment.created_at).toLocaleDateString()}
                                        </span>
                                    </div>
                                    <p className="text-slate-700">{comment.content}</p>
                                </div>
                                {(currentUser && (currentUser.id === comment.user_id || isOwner)) && (
                                    <button
                                        onClick={() => handleDeleteComment(comment.id)}
                                        className="text-slate-400 hover:text-red-600 transition-colors self-start"
                                        title="Delete comment"
                                    >
                                        🗑️
                                    </button>
                                )}
                            </div>
                        ))}

                        {comments.length === 0 && (
                            <p className="text-slate-500 text-center py-8">No comments yet. Be the first!</p>
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
}
