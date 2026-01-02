'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';

export default function DashboardPage() {
    const router = useRouter();
    const [user, setUser] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [recipes, setRecipes] = useState<any[]>([]);
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        const checkUserAndFetchRecipes = async () => {
            try {
                const { data: { session } } = await supabase.auth.getSession();
                if (!session) {
                    router.push('/signin');
                    return;
                }

                setUser(session.user);

                // Fetch ALL Recipes (not just user's)
                const { data: allRecipes, error } = await supabase
                    .from('recipes')
                    .select('*')
                    .order('created_at', { ascending: false });

                if (error) {
                    console.error('Error fetching recipes:', error);
                } else {
                    setRecipes(allRecipes || []);
                }

            } catch (error) {
                console.error('Error checking session:', error);
            } finally {
                setLoading(false);
            }
        };

        checkUserAndFetchRecipes();
    }, [router]);

    const handleSignOut = async () => {
        await supabase.auth.signOut();
        router.push('/signin');
    };

    // Filter recipes based on search query
    const filteredRecipes = recipes.filter(recipe =>
        recipe.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (recipe.description && recipe.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (recipe.category && recipe.category.toLowerCase().includes(searchQuery.toLowerCase()))
    );

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
                <div className="text-slate-600">Loading...</div>
            </div>
        );
    }

    if (!user) return null;

    return (
        <div className="min-h-screen bg-slate-50">
            <nav className="bg-white shadow-sm border-b border-slate-200 px-4 py-4">
                <div className="max-w-7xl mx-auto flex justify-between items-center">
                    <Link href="/" className="text-xl font-bold text-slate-900">
                        Recipe Platform
                    </Link>
                    <div className="flex items-center gap-4">
                        <span className="text-sm text-slate-600 hidden md:inline">
                            Welcome, {user.user_metadata?.full_name || user.email}
                        </span>
                        <Link
                            href="/recipes/create"
                            className="px-4 py-2 text-sm font-medium text-white bg-green-600 hover:bg-green-700 rounded-lg transition-colors shadow-sm"
                        >
                            Create Recipe
                        </Link>
                        <Link
                            href="/profile"
                            className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-lg transition-colors"
                        >
                            Profile
                        </Link>
                        <button
                            onClick={handleSignOut}
                            className="px-4 py-2 text-sm font-medium text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                        >
                            Sign Out
                        </button>
                    </div>
                </div>
            </nav>

            <main className="max-w-7xl mx-auto px-4 py-8">
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                        <div>
                            <h1 className="text-2xl font-bold text-slate-900 mb-2">
                                Discover Recipes
                            </h1>
                            <p className="text-slate-600">
                                Explore and share culinary creations from the community.
                            </p>
                        </div>

                        <div className="w-full md:w-72">
                            <input
                                type="text"
                                placeholder="Search recipes..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-slate-900"
                            />
                        </div>
                    </div>

                    <h2 className="text-xl font-semibold text-slate-800 mb-6">All Recipes</h2>

                    {filteredRecipes.length === 0 ? (
                        <div className="text-center py-12 bg-slate-50 rounded-xl border border-dashed border-slate-300">
                            {recipes.length === 0 ? (
                                <>
                                    <p className="text-slate-500 mb-4">No recipes found. Be the first to share one!</p>
                                    <Link
                                        href="/recipes/create"
                                        className="inline-block px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                                    >
                                        Create Your First Recipe
                                    </Link>
                                </>
                            ) : (
                                <p className="text-slate-500">No recipes match your search.</p>
                            )}
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {filteredRecipes.map((recipe) => (
                                <Link
                                    key={recipe.id}
                                    href={`/recipes/${recipe.id}`}
                                    className="block group"
                                >
                                    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden hover:shadow-md transition-shadow h-full flex flex-col">
                                        {recipe.image_url ? (
                                            <div className="h-48 bg-slate-100 relative overflow-hidden">
                                                <img
                                                    src={recipe.image_url}
                                                    alt={recipe.title}
                                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                                />
                                            </div>
                                        ) : (
                                            <div className="h-48 bg-slate-100 flex items-center justify-center text-slate-400">
                                                No Image
                                            </div>
                                        )}
                                        <div className="p-6 flex-1 flex flex-col">
                                            <div className="flex justify-between items-start mb-2">
                                                <h3 className="font-bold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-1">
                                                    {recipe.title}
                                                </h3>
                                                {recipe.category && (
                                                    <span className="text-xs px-2 py-1 bg-blue-50 text-blue-600 rounded-full shrink-0 ml-2">
                                                        {recipe.category}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-sm text-slate-600 line-clamp-2 mb-4 flex-1">
                                                {recipe.description}
                                            </p>
                                            <div className="flex items-center text-xs text-slate-500 mt-auto pt-4 border-t border-slate-50">
                                                <span>⏱ {recipe.cooking_time} {typeof recipe.cooking_time === 'number' ? 'mins' : ''}</span>
                                            </div>
                                        </div>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}
