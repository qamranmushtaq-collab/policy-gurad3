'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

export default function CreateRecipePage() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [formData, setFormData] = useState({
        title: '',
        description: '',
        ingredients: '',
        instructions: '',
        cooking_time: '',
        image_url: '',
        category: 'Dinner' // Default category
    });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            const { data: { user } } = await supabase.auth.getUser();

            if (!user) {
                throw new Error('You must be signed in to create a recipe');
            }

            // Format ingredients as PostgreSQL array literal: {"Item 1","Item 2"}
            const ingredientsArray = formData.ingredients.split('\n').filter(i => i.trim());
            const ingredientsLiteral = `{${ingredientsArray.map(i => `"${i.replace(/"/g, '\\"')}"`).join(',')}}`;

            // Format instructions as PostgreSQL array literal
            const instructionsArray = formData.instructions.split('\n').filter(i => i.trim());
            const instructionsLiteral = `{${instructionsArray.map(i => `"${i.replace(/"/g, '\\"')}"`).join(',')}}`;

            const recipeData = {
                title: formData.title,
                description: formData.description,
                ingredients: ingredientsLiteral,
                instructions: instructionsLiteral,
                cooking_time: parseInt(formData.cooking_time) || 0,
                user_id: user.id,
                category: formData.category
            } as any;

            if (formData.image_url) {
                recipeData.image_url = formData.image_url;
            }

            const { error: insertError } = await supabase
                .from('recipes')
                .insert([recipeData]);

            if (insertError) throw insertError;

            router.push('/dashboard');
            router.refresh();

        } catch (err: any) {
            console.error('Recipe creation error:', err);
            // Keep debug logging for now in case logic fails again, but clean up user facing error if needed
            setError(err.message || 'An error occurred');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50">
            <nav className="bg-white shadow-sm border-b border-slate-200 px-4 py-4">
                <div className="max-w-7xl mx-auto flex justify-between items-center">
                    <Link href="/dashboard" className="text-xl font-bold text-slate-900">
                        Recipe Platform
                    </Link>
                    <div className="flex items-center gap-4">
                        <Link
                            href="/dashboard"
                            className="text-sm font-medium text-slate-600 hover:text-slate-900"
                        >
                            Cancel
                        </Link>
                    </div>
                </div>
            </nav>

            <main className="max-w-3xl mx-auto px-4 py-8">
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
                    <h1 className="text-2xl font-bold text-slate-900 mb-6">Create New Recipe</h1>

                    {error && (
                        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div>
                            <label htmlFor="title" className="block text-sm font-medium text-slate-700 mb-2">
                                Recipe Title
                            </label>
                            <input
                                id="title"
                                name="title"
                                type="text"
                                required
                                value={formData.title}
                                onChange={handleChange}
                                placeholder="e.g. Grandma's Apple Pie"
                                className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors text-slate-900"
                            />
                        </div>

                        <div>
                            <label htmlFor="description" className="block text-sm font-medium text-slate-700 mb-2">
                                Description
                            </label>
                            <textarea
                                id="description"
                                name="description"
                                rows={3}
                                value={formData.description}
                                onChange={handleChange}
                                placeholder="Short description of your recipe..."
                                className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors text-slate-900"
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
                                <label htmlFor="cooking_time" className="block text-sm font-medium text-slate-700 mb-2">
                                    Cooking Time
                                </label>
                                <input
                                    id="cooking_time"
                                    name="cooking_time"
                                    type="text"
                                    required
                                    value={formData.cooking_time}
                                    onChange={handleChange}
                                    placeholder="e.g. 45 mins"
                                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors text-slate-900"
                                />
                            </div>

                            <div>
                                <label htmlFor="image_url" className="block text-sm font-medium text-slate-700 mb-2">
                                    Image URL (Optional)
                                </label>
                                <input
                                    id="image_url"
                                    name="image_url"
                                    type="url"
                                    value={formData.image_url}
                                    onChange={handleChange}
                                    placeholder="https://..."
                                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors text-slate-900"
                                />
                            </div>
                        </div>

                        <div>
                            <label htmlFor="ingredients" className="block text-sm font-medium text-slate-700 mb-2">
                                Ingredients (one per line)
                            </label>
                            <textarea
                                id="ingredients"
                                name="ingredients"
                                required
                                rows={5}
                                value={formData.ingredients}
                                onChange={handleChange}
                                placeholder="2 cups flour&#10;1 tsp salt&#10;..."
                                className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors font-mono text-sm text-slate-900"
                            />
                        </div>

                        <div>
                            <label htmlFor="instructions" className="block text-sm font-medium text-slate-700 mb-2">
                                Instructions
                            </label>
                            <textarea
                                id="instructions"
                                name="instructions"
                                required
                                rows={8}
                                value={formData.instructions}
                                onChange={handleChange}
                                placeholder="Step 1: Preheat oven..."
                                className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors text-slate-900"
                            />
                        </div>

                        <div className="pt-4 flex items-center justify-end gap-4">
                            <Link
                                href="/dashboard"
                                className="px-6 py-2.5 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
                            >
                                Cancel
                            </Link>
                            <button
                                type="submit"
                                disabled={loading}
                                className="px-6 py-2.5 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg transition-colors shadow-sm hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {loading ? 'Creating...' : 'Create Recipe'}
                            </button>
                        </div>
                    </form>
                </div>
            </main>
        </div>
    );
}
