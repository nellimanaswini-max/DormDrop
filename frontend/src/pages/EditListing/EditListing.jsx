import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../services/api";
import ImageUploader from "../../components/create-listing/ImageUploader";
import ListingForm from "../../components/create-listing/ListingForm";

export default function EditListing({ updateListing }) {
    const { id } = useParams();
    const navigate = useNavigate();

    const [image, setImage] = useState("");
    const [title, setTitle] = useState("");
    const [price, setPrice] = useState("");
    const [category, setCategory] = useState("");
    const [condition, setCondition] = useState("");
    const [description, setDescription] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        const fetchListing = async () => {
            try {
                const response = await api.get(`/listings/${id}`);
                const listing = response.data?.listing || response.data;

                setTitle(listing.title || "");
                setPrice(listing.price ?? "");
                setCategory(listing.category || "");
                setCondition(listing.condition || "");
                setDescription(listing.description || "");
                setImage(listing.image || "");
            } catch (error) {
                console.error("Fetch Listing Error:", error);
                toast.error(
                    error.response?.data?.message || "Unable to load listing."
                );
                navigate("/profile");
            } finally {
                setLoading(false);
            }
        };

        fetchListing();
    }, [id, navigate]);

    const handleUpdate = async (e) => {
        e.preventDefault();

        if (!title.trim()) {
            toast.error("Please enter a title.");
            return;
        }

        if (price === "" || Number(price) < 0) {
            toast.error("Please enter a valid price.");
            return;
        }

        if (!category) {
            toast.error("Please select a category.");
            return;
        }

        if (!condition) {
            toast.error("Please select a condition.");
            return;
        }

        if (!description.trim()) {
            toast.error("Please enter a description.");
            return;
        }

        if (!image) {
            toast.error("Please add an image.");
            return;
        }

        try {
            setSaving(true);

            const response = await api.put(`/listings/${id}`, {
                title: title.trim(),
                price: Number(String(price).replace(/[₹,]/g, "")),
                category,
                condition,
                description: description.trim(),
                image,
            });

            const updatedListing =
                response.data?.listing || response.data;

            if (updateListing) {
                updateListing(updatedListing);
            }

            toast.success("Listing updated successfully!");
            navigate("/profile");
        } catch (error) {
            console.error("Update Listing Error:", error);
            toast.error(
                error.response?.data?.message || "Unable to update listing."
            );
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-stone-50 flex items-center justify-center">
                <p className="text-stone-500">Loading listing...</p>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-stone-50 px-4 py-10">
            <div className="max-w-3xl mx-auto">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-stone-900">
                        Edit Listing
                    </h1>
                    <p className="mt-2 text-stone-500">
                        Update your listing details and save your changes.
                    </p>
                </div>

                <div className="bg-white rounded-2xl shadow-sm border border-stone-200 p-6">
                    <div className="mb-8">
                        <h2 className="text-lg font-semibold text-stone-900 mb-4">
                            Listing Image
                        </h2>

                        <ImageUploader
                            image={image}
                            setImage={setImage}
                        />
                    </div>

                    <ListingForm
                        title={title}
                        setTitle={setTitle}
                        price={price}
                        setPrice={setPrice}
                        category={category}
                        setCategory={setCategory}
                        condition={condition}
                        setCondition={setCondition}
                        description={description}
                        setDescription={setDescription}
                        handlePublish={handleUpdate}
                        submitLabel={saving ? "Saving..." : "Save Changes"}
                    />
                </div>
            </div>
        </div>
    );
}