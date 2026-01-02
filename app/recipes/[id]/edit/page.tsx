'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

export default function EditRecipePage() {
    const { id } = useParams();
    const router = useRouter();

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [formData, setFormData] = useState({
        title: '',
        description: '',
        ingredients: '',
        instructions: '',
        cooking_time: '',
        image_url: '',
        category: 'Dinner'
    });

    const fetchData = useCallback(async () => {
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                router.push('/signin');
                return;
            }

            const { data, error } = await supabase
                .from('recipes')
                .select('*')
                .eq('id', id)
                .single();

            if (error) throw error;

            // Verify Ownership
            if (data.user_id !== user.id) {
                router.push('/dashboard'); // Unauthorized
                return;
            }

            // Handle potential array or string format for existing data
            const ingredientsStr = Array.isArray(data.ingredients)
                ? data.ingredients.join('\n')
                : (data.ingredients || '');

            const instructionsStr = Array.isArray(data.instructions)
                ? data.instructions.join('\n')
                : (data.instructions || '');

            setFormData({
                title: data.title,
                description: data.description || '',
                ingredients: ingredientsStr,
                instructions: instructionsStr,
                cooking_time: data.cooking_time || '',
                image_url: '', // Explicitly ignoring image_url as it's not in schema
                category: data.category || 'Dinner'
            });

        } catch (err) {
            console.error('Error fetching recipe:', err);
            setError('Failed to load recipe');
        } finally {
            setLoading(false);
        }
    }, [id, router]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            // Format ingredients as PostgreSQL array literal
            const ingredientsArray = formData.ingredients.split('\n').filter(i => i.trim());
            const ingredientsLiteral = `{${ingredientsArray.map(i => `"${i.replace(/"/g, '\\"')}"`).join(',')}}`;

            // Format instructions as PostgreSQL array literal
            const instructionsArray = formData.instructions.split('\n').filter(i => i.trim());
            const instructionsLiteral = `{${instructionsArray.map(i => `"${i.replace(/"/g, '\\"')}"`).join(',')}}`;

            const updateData = {
                title: formData.title,
                description: formData.description,
                ingredients: ingredientsLiteral,
                instructions: instructionsLiteral,
                cooking_time: parseInt(formData.cooking_time as string) || 0,
                category: formData.category
            } as any;

            // Only add image_url if we decide to re-enable it and column exists, currently removed to fix error
            // if (formData.image_url) updateData.image_url = formData.image_url;

            const { error } = await supabase
                .from('recipes')
                .update(updateData)
                .eq('id', id);

            if (error) throw error;

            router.push(`/recipes/${id}`);
            router.refresh();

        } catch (err: any) {
            console.error('Error updating recipe:', err);
            setError(err.message);
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!confirm('Are you sure you want to delete this recipe? This cannot be undone.')) return;

        setSaving(true);
        try {
            const { error } = await supabase
                .from('recipes')
                .delete()
                .eq('id', id);

            if (error) throw error;

            router.push('/dashboard');
            router.refresh();

        } catch (err: any) {
            setError(err.message);
            setSaving(false);
        }
    };

    if (loading) {
        return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
    }

    return (
        <div className="min-h-screen bg-slate-50">
            <nav className="bg-white shadow-sm border-b border-slate-200 px-4 py-4">
                <div className="max-w-7xl mx-auto flex justify-between items-center">
                    <Link href="/dashboard" className="text-xl font-bold text-slate-900">
                        Recipe Platform
                    </Link>
                    <button onClick={handleDelete} className="text-sm font-medium text-red-600 hover:text-red-700">
                        Delete Recipe
                    </button>
                </div>
            </nav>

            <main className="max-w-3xl mx-auto px-4 py-8">
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
                    <h1 className="text-2xl font-bold text-slate-900 mb-6">Edit Recipe</h1>

                    {error && (
                        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleUpdate} className="space-y-6">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-2">Recipe Title</label>
                            <input
                                name="title"
                                type="text"
                                required
                                value={formData.title}
                                onChange={handleChange}
                                className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-slate-900"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-2">Description</label>
                            <textarea
                                name="description"
                                rows={3}
                                value={formData.description}
                                onChange={handleChange}
                                className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none block text-slate-900"
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label htmlFor="category" className="block text-sm font-medium text-slate-700 mb-2">
                                    Category
                                </label>
                                <select
                                    id="category"
                                    name="category"
                                    value={formData.category}
                                    onChange={handleChange}
                                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors text-slate-900 bg-white"
                                >
                                    <option value="Breakfast">Breakfast</option>
                                    <option value="Lunch">Lunch</option>
                                    <option value="Dinner">Dinner</option>
                                    <option value="Dessert">Dessert</option>
                                    <option value="Snack">Snack</option>
                                    <option value="Vegetarian">Vegetarian</option>
                                    <option value="Vegan">Vegan</option>
                                    <option value="Other">Other</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-2">Cooking Time</label>
                                <input
                                    name="cooking_time"
                                    type="text"
                                    required
                                    value={formData.cooking_time}
                                    onChange={handleChange}
                                    placeholder="e.g. 45"
                                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-slate-900"
                                />
                            </div>
                        </div>

                        {/* Image URL input removed to avoid schema error, add back if column is restored */}

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-2">Ingredients (one per line)</label>
                            <textarea
                                name="ingredients"
                                required
                                rows={5}
                                value={formData.ingredients}
                                onChange={handleChange}
                                className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none font-mono text-sm text-slate-900"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-2">Instructions</label>
                            <textarea
                                name="instructions"
                                required
                                rows={8}
                                value={formData.instructions}
                                onChange={handleChange}
                                className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-slate-900"
                            />
                        </div>

                        <div className="pt-4 flex items-center justify-end gap-4">
                            <Link
                                href={`/recipes/${id}`}
                                className="px-6 py-2.5 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
                            >
                                Cancel
                            </Link>
                            <button
                                type="submit"
                                disabled={saving}
                                className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors shadow-sm hover:shadow-md disabled:opacity-50"
                            >
                                {saving ? 'Saving...' : 'Save Changes'}
                            </button>
                        </div>
                    </form>
                </div>
            </main>
        </div>
    );
}
