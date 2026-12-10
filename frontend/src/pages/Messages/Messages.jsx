import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import {
    MessageSquare,
    Send,
    Search,
    User,
    Trash2,
    ArrowLeft,
    Mail,
    MapPin,
    Home,
    AtSign,
    X,
    ShieldCheck,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";

export default function Messages({ onMessagesRead, onSelectConversation }) {
    const location = useLocation();
    const [conversations, setConversations] = useState([]);
    const [searchedUsers, setSearchedUsers] = useState([]);
    const [searchingUsers, setSearchingUsers] = useState(false);
    const [selectedConversation, setSelectedConversation] = useState(null);
    const [messages, setMessages] = useState([]);
    const [message, setMessage] = useState("");
    const [searchQuery, setSearchQuery] = useState("");
    const [loading, setLoading] = useState(true);
    const [messagesLoading, setMessagesLoading] = useState(false);
    const [clearingChat, setClearingChat] = useState(false);
    const [showUserProfileModal, setShowUserProfileModal] = useState(false);

    useEffect(() => {
        const fetchConversations = async () => {
            try {
                const response = await api.get("/conversations");
                const loadedConversations = response.data?.conversations || [];
                setConversations(loadedConversations);

                const conversationId = location.state?.conversationId;

                if (conversationId) {
                    const conversation = loadedConversations.find(
                        (item) => String(item._id) === String(conversationId)
                    );

                    if (conversation) {
                        setSelectedConversation(conversation);
                    }
                }
            } catch (error) {
                console.error("Fetch Conversations Error:", error);
                toast.error(
                    error.response?.data?.message || "Unable to load conversations."
                );
            } finally {
                setLoading(false);
            }
        };

        fetchConversations();
    }, [location.state?.conversationId]);

    useEffect(() => {
        if (onSelectConversation) {
            onSelectConversation(selectedConversation?._id || null);
        }
        setShowUserProfileModal(false);
    }, [selectedConversation, onSelectConversation]);

    useEffect(() => {
        return () => {
            if (onSelectConversation) {
                onSelectConversation(null);
            }
        };
    }, [onSelectConversation]);

    useEffect(() => {
        const trimmed = searchQuery.trim();
        if (!trimmed) return;

        const timer = setTimeout(async () => {
            try {
                setSearchingUsers(true);
                const response = await api.get(
                    `/auth/search?q=${encodeURIComponent(trimmed)}`
                );
                setSearchedUsers(response.data?.users || []);
            } catch (error) {
                console.error("Search Users Error:", error);
            } finally {
                setSearchingUsers(false);
            }
        }, 250);

        return () => clearTimeout(timer);
    }, [searchQuery]);

    useEffect(() => {
        if (!selectedConversation?._id) return;

        const fetchMessages = async () => {
            try {
                setMessagesLoading(true);
                const response = await api.get(
                    `/messages/${selectedConversation._id}`
                );
                setMessages(response.data?.messages || []);
                if (onMessagesRead) {
                    onMessagesRead();
                }
            } catch (error) {
                console.error("Fetch Messages Error:", error);
                toast.error(
                    error.response?.data?.message || "Unable to load messages."
                );
                setMessages([]);
            } finally {
                setMessagesLoading(false);
            }
        };

        fetchMessages();
    }, [selectedConversation, onMessagesRead]);

    const getCurrentUser = () => {
        try {
            return JSON.parse(localStorage.getItem("user") || "null");
        } catch {
            return null;
        }
    };

    const getCurrentUserId = () => {
        const currentUser = getCurrentUser();
        return currentUser?._id || currentUser?.id || "";
    };

    const getOtherUser = (conversation) => {
        const currentUserId = getCurrentUserId();

        if (!currentUserId) return conversation.seller;

        return String(conversation.buyer?._id) === String(currentUserId)
            ? conversation.seller
            : conversation.buyer;
    };

    const getUsernameHandle = (user) => {
        if (!user) return "user";
        if (user.username) return String(user.username).replace(/^@/, "");
        if (user.email) return String(user.email).split("@")[0];
        return "dormdrop_user";
    };

    const filteredConversations = conversations.filter((conversation) => {
        const query = searchQuery.trim().toLowerCase();
        if (!query) return true;

        const otherUser = getOtherUser(conversation);
        const fullName = (otherUser?.name || "").toLowerCase();
        const email = (otherUser?.email || "").toLowerCase();
        const username = getUsernameHandle(otherUser).toLowerCase();
        const listingTitle = (conversation.listing?.title || "").toLowerCase();

        return (
            fullName.includes(query) ||
            email.includes(query) ||
            username.includes(query) ||
            listingTitle.includes(query)
        );
    });

    const handleStartDirectChat = async (user) => {
        try {
            const response = await api.post("/conversations", {
                recipientId: user._id,
            });

            const conversation = response.data?.conversation;
            if (!conversation) return;

            setConversations((prev) => {
                const exists = prev.some(
                    (c) => String(c._id) === String(conversation._id)
                );
                return exists ? prev : [conversation, ...prev];
            });

            setSelectedConversation(conversation);
            setSearchQuery("");
            setSearchedUsers([]);
        } catch (error) {
            console.error("Start Direct Chat Error:", error);
            toast.error(
                error.response?.data?.message || "Unable to start chat."
            );
        }
    };

    const handleClearChat = async () => {
        if (!selectedConversation?._id || clearingChat) return;
        if (!window.confirm("Clear all messages in this chat?")) return;

        try {
            setClearingChat(true);
            await api.delete(`/messages/${selectedConversation._id}`);
            setMessages([]);

            setConversations((prev) =>
                prev.map((conv) =>
                    conv._id === selectedConversation._id
                        ? { ...conv, lastMessage: "" }
                        : conv
                )
            );

            setSelectedConversation((prev) =>
                prev ? { ...prev, lastMessage: "" } : prev
            );

            toast.success("Chat cleared.");
        } catch (error) {
            console.error("Clear Chat Error:", error);
            toast.error(
                error.response?.data?.message || "Unable to clear chat."
            );
        } finally {
            setClearingChat(false);
        }
    };

    const handleSend = async (e) => {
        e.preventDefault();

        if (!message.trim() || !selectedConversation?._id) return;

        try {
            const response = await api.post("/messages", {
                conversationId: selectedConversation._id,
                text: message.trim(),
            });

            const newMessage = response.data?.message;

            if (newMessage) {
                setMessages((prev) => [...prev, newMessage]);
            }

            setConversations((prev) =>
                prev.map((conversation) =>
                    conversation._id === selectedConversation._id
                        ? {
                              ...conversation,
                              lastMessage: message.trim(),
                              updatedAt: new Date().toISOString(),
                          }
                        : conversation
                )
            );

            setSelectedConversation((prev) =>
                prev
                    ? {
                          ...prev,
                          lastMessage: message.trim(),
                          updatedAt: new Date().toISOString(),
                      }
                    : prev
            );

            setMessage("");
        } catch (error) {
            console.error("Send Message Error:", error);
            toast.error(
                error.response?.data?.message || "Unable to send message."
            );
        }
    };

    const currentUserId = getCurrentUserId();
    const isSearching = searchQuery.trim().length > 0;
    const activeOtherUser = selectedConversation
        ? getOtherUser(selectedConversation)
        : null;

    return (
        <div className="min-h-[70vh] bg-stone-50">
            <div className="mb-6">
                <h1 className="text-3xl font-bold text-stone-900">Messages</h1>
                <p className="mt-1 text-stone-500">
                    Chat with buyers and sellers on DormDrop.
                </p>
            </div>

            <div className="bg-white border border-stone-200 rounded-2xl shadow-sm overflow-hidden h-[650px] flex">
                <div
                    className={`${
                        selectedConversation ? "hidden md:flex" : "flex"
                    } w-full md:w-80 border-r border-stone-200 flex-col`}
                >
                    <div className="p-4 border-b border-stone-200">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => {
                                    const val = e.target.value;
                                    setSearchQuery(val);
                                    if (!val.trim()) {
                                        setSearchedUsers([]);
                                    }
                                }}
                                placeholder="Search people by name or email..."
                                className="w-full pl-10 pr-4 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto">
                        {loading ? (
                            <div className="p-6 text-center text-sm text-stone-500">
                                Loading conversations...
                            </div>
                        ) : isSearching ? (
                            <div>
                                {filteredConversations.length > 0 && (
                                    <div>
                                        <p className="px-4 pt-3 pb-1 text-xs font-bold uppercase tracking-wider text-stone-400">
                                            Conversations
                                        </p>
                                        {filteredConversations.map((conversation) => {
                                            const otherUser = getOtherUser(conversation);
                                            return (
                                                <button
                                                    key={conversation._id}
                                                    onClick={() =>
                                                        setSelectedConversation(conversation)
                                                    }
                                                    className={`w-full text-left p-4 border-b border-stone-100 hover:bg-stone-50 transition ${
                                                        selectedConversation?._id ===
                                                        conversation._id
                                                            ? "bg-blue-50"
                                                            : ""
                                                    }`}
                                                >
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-11 h-11 rounded-full bg-stone-100 flex items-center justify-center overflow-hidden">
                                                            {otherUser?.avatar ? (
                                                                <img
                                                                    src={otherUser.avatar}
                                                                    alt={otherUser.name || "User"}
                                                                    className="w-full h-full object-cover"
                                                                />
                                                            ) : (
                                                                <User className="w-5 h-5 text-stone-500" />
                                                            )}
                                                        </div>
                                                        <div className="min-w-0">
                                                            <p className="font-semibold text-stone-900 truncate">
                                                                {otherUser?.name || "DormDrop User"}
                                                            </p>
                                                            <p className="text-sm text-stone-500 truncate">
                                                                {conversation.lastMessage ||
                                                                    conversation.listing?.title ||
                                                                    "No messages yet"}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}

                                <div>
                                    <p className="px-4 pt-3 pb-1 text-xs font-bold uppercase tracking-wider text-stone-400">
                                        People on DormDrop
                                    </p>
                                    {searchingUsers ? (
                                        <div className="p-4 text-sm text-stone-500">
                                            Searching users...
                                        </div>
                                    ) : searchedUsers.length === 0 ? (
                                        <div className="p-4 text-sm text-stone-500">
                                            No users found matching "{searchQuery}".
                                        </div>
                                    ) : (
                                        searchedUsers.map((user) => (
                                            <button
                                                key={user._id}
                                                onClick={() => handleStartDirectChat(user)}
                                                className="w-full text-left p-4 border-b border-stone-100 hover:bg-blue-50/60 transition"
                                            >
                                                <div className="flex items-center gap-3">
                                                    <div className="w-11 h-11 rounded-full bg-blue-50 flex items-center justify-center overflow-hidden">
                                                        {user.avatar ? (
                                                            <img
                                                                src={user.avatar}
                                                                alt={user.name}
                                                                className="w-full h-full object-cover"
                                                            />
                                                        ) : (
                                                            <User className="w-5 h-5 text-blue-600" />
                                                        )}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="font-semibold text-stone-900 truncate">
                                                            {user.name}
                                                        </p>
                                                        <p className="text-xs text-stone-500 truncate">
                                                            @{getUsernameHandle(user)} · {user.campus}
                                                        </p>
                                                    </div>
                                                </div>
                                            </button>
                                        ))
                                    )}
                                </div>
                            </div>
                        ) : conversations.length === 0 ? (
                            <div className="h-full flex items-center justify-center px-6 text-center">
                                <div>
                                    <div className="w-14 h-14 mx-auto mb-3 rounded-full bg-blue-50 flex items-center justify-center">
                                        <MessageSquare className="w-7 h-7 text-blue-600" />
                                    </div>
                                    <h2 className="font-semibold text-stone-900">
                                        No conversations yet
                                    </h2>
                                    <p className="text-sm text-stone-500 mt-1">
                                        Search a student above or contact a seller to start chatting.
                                    </p>
                                </div>
                            </div>
                        ) : (
                            conversations.map((conversation) => {
                                const otherUser = getOtherUser(conversation);

                                return (
                                    <button
                                        key={conversation._id}
                                        onClick={() =>
                                            setSelectedConversation(conversation)
                                        }
                                        className={`w-full text-left p-4 border-b border-stone-100 hover:bg-stone-50 transition ${
                                            selectedConversation?._id ===
                                            conversation._id
                                                ? "bg-blue-50"
                                                : ""
                                        }`}
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="w-11 h-11 rounded-full bg-stone-100 flex items-center justify-center overflow-hidden">
                                                {otherUser?.avatar ? (
                                                    <img
                                                        src={otherUser.avatar}
                                                        alt={otherUser.name || "User"}
                                                        className="w-full h-full object-cover"
                                                    />
                                                ) : (
                                                    <User className="w-5 h-5 text-stone-500" />
                                                )}
                                            </div>

                                            <div className="min-w-0">
                                                <p className="font-semibold text-stone-900 truncate">
                                                    {otherUser?.name ||
                                                        "DormDrop User"}
                                                </p>
                                                <p className="text-sm text-stone-500 truncate">
                                                    {conversation.lastMessage ||
                                                        conversation.listing?.title ||
                                                        "Direct message"}
                                                </p>
                                            </div>
                                        </div>
                                    </button>
                                );
                            })
                        )}
                    </div>
                </div>

                <div
                    className={`${
                        selectedConversation ? "flex" : "hidden md:flex"
                    } flex-1 flex-col`}
                >
                    {!selectedConversation ? (
                        <div className="flex-1 flex items-center justify-center text-center px-6">
                            <div>
                                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-blue-50 flex items-center justify-center">
                                    <MessageSquare className="w-8 h-8 text-blue-600" />
                                </div>
                                <h2 className="text-xl font-semibold text-stone-900">
                                    Select a conversation
                                </h2>
                                <p className="text-stone-500 mt-2">
                                    Choose a conversation or search for a student to message.
                                </p>
                            </div>
                        </div>
                    ) : (
                        <>
                            <div className="p-4 border-b border-stone-200 flex items-center justify-between gap-3">
                                <div className="flex items-center gap-3 min-w-0">
                                    <button
                                        type="button"
                                        onClick={() => setSelectedConversation(null)}
                                        title="Back to conversations"
                                        className="p-2 rounded-xl text-stone-600 hover:bg-stone-100 transition shrink-0"
                                    >
                                        <ArrowLeft className="w-4 h-4" />
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setShowUserProfileModal(true)}
                                        title="View profile details"
                                        className="flex items-center gap-3 min-w-0 text-left group"
                                    >
                                        <div className="w-10 h-10 rounded-full bg-stone-100 flex items-center justify-center overflow-hidden shrink-0 ring-2 ring-transparent group-hover:ring-blue-500 transition">
                                            {activeOtherUser?.avatar ? (
                                                <img
                                                    src={activeOtherUser.avatar}
                                                    alt={activeOtherUser.name || "User"}
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <User className="w-5 h-5 text-stone-500" />
                                            )}
                                        </div>

                                        <div className="min-w-0">
                                            <h2 className="font-semibold text-stone-900 truncate group-hover:text-blue-600 transition">
                                                {activeOtherUser?.name ||
                                                    "DormDrop User"}
                                            </h2>
                                            <p className="text-xs text-stone-500 truncate">
                                                @{getUsernameHandle(activeOtherUser)}
                                                {selectedConversation.listing?.title
                                                    ? ` · ${selectedConversation.listing.title}`
                                                    : ""}
                                            </p>
                                        </div>
                                    </button>
                                </div>

                                <button
                                    type="button"
                                    onClick={handleClearChat}
                                    disabled={clearingChat || messages.length === 0}
                                    className="px-3 py-2 text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 rounded-xl transition flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                                >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    {clearingChat ? "Clearing..." : "Clear Chat"}
                                </button>
                            </div>

                            <div className="flex-1 p-6 overflow-y-auto">
                                {messagesLoading ? (
                                    <div className="h-full flex items-center justify-center text-sm text-stone-500">
                                        Loading messages...
                                    </div>
                                ) : messages.length === 0 ? (
                                    <div className="h-full flex items-center justify-center text-sm text-stone-400">
                                        No messages yet. Start the conversation!
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        {messages.map((item) => {
                                            const isMine =
                                                String(item.sender?._id || item.sender) ===
                                                String(currentUserId);

                                            return (
                                                <div
                                                    key={item._id}
                                                    className={`flex ${
                                                        isMine
                                                            ? "justify-end"
                                                            : "justify-start"
                                                    }`}
                                                >
                                                    <div
                                                        className={`max-w-[70%] px-4 py-2.5 rounded-2xl text-sm ${
                                                            isMine
                                                                ? "bg-blue-600 text-white rounded-br-md"
                                                                : "bg-stone-100 text-stone-900 rounded-bl-md"
                                                        }`}
                                                    >
                                                        {item.text}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            <form
                                onSubmit={handleSend}
                                className="p-4 border-t border-stone-200 flex gap-3"
                            >
                                <input
                                    type="text"
                                    value={message}
                                    onChange={(e) =>
                                        setMessage(e.target.value)
                                    }
                                    placeholder="Type a message..."
                                    className="flex-1 px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                                />

                                <button
                                    type="submit"
                                    disabled={!message.trim()}
                                    className="px-5 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <Send className="w-4 h-4" />
                                    Send
                                </button>
                            </form>
                        </>
                    )}
                </div>
            </div>

            {showUserProfileModal && activeOtherUser && (
                <div
                    className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
                    onClick={() => setShowUserProfileModal(false)}
                >
                    <div
                        className="w-full max-w-sm bg-white rounded-2xl border border-stone-200 shadow-xl p-6"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between mb-5">
                            <h3 className="text-lg font-bold text-stone-900">
                                Contact Info
                            </h3>
                            <button
                                type="button"
                                onClick={() => setShowUserProfileModal(false)}
                                className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-100"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="flex flex-col items-center text-center pb-5 border-b border-stone-100">
                            <div className="w-20 h-20 rounded-full bg-stone-100 flex items-center justify-center overflow-hidden mb-3">
                                {activeOtherUser.avatar ? (
                                    <img
                                        src={activeOtherUser.avatar}
                                        alt={activeOtherUser.name || "User"}
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <User className="w-9 h-9 text-stone-500" />
                                )}
                            </div>
                            <h4 className="text-xl font-bold text-stone-900">
                                {activeOtherUser.name || "DormDrop User"}
                            </h4>
                            {activeOtherUser.isCampusVerified && (
                                <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-100 border border-emerald-200 px-2.5 py-1 text-xs font-bold text-emerald-700">
                                    <ShieldCheck size={11} />Verified Student
                                </span>
                            )}
                            <p className="text-sm text-blue-600 font-medium mt-0.5">
                                @{getUsernameHandle(activeOtherUser)}
                            </p>
                        </div>

                        <div className="pt-4 space-y-3 text-sm">
                            <div className="flex items-center gap-3 text-stone-700">
                                <AtSign className="w-4 h-4 text-stone-400 shrink-0" />
                                <div>
                                    <p className="text-xs text-stone-400">Username</p>
                                    <p className="font-medium">
                                        @{getUsernameHandle(activeOtherUser)}
                                    </p>
                                </div>
                            </div>

                            {activeOtherUser?.settings?.privacy?.showEmail !== false && (
                                <div className="flex items-center gap-3 text-stone-700">
                                    <Mail className="w-4 h-4 text-stone-400 shrink-0" />
                                    <div className="min-w-0">
                                        <p className="text-xs text-stone-400">Email</p>
                                        <p className="font-medium truncate">
                                            {activeOtherUser.email || "Not available"}
                                        </p>
                                    </div>
                                </div>
                            )}

                            {activeOtherUser.campus && (
                                <div className="flex items-center gap-3 text-stone-700">
                                    <MapPin className="w-4 h-4 text-stone-400 shrink-0" />
                                    <div>
                                        <p className="text-xs text-stone-400">Campus</p>
                                        <p className="font-medium">
                                            {activeOtherUser.campus}
                                        </p>
                                    </div>
                                </div>
                            )}

                            {activeOtherUser.residenceHall &&
                                activeOtherUser?.settings?.privacy?.showResidenceHall !== false && (
                                <div className="flex items-center gap-3 text-stone-700">
                                    <Home className="w-4 h-4 text-stone-400 shrink-0" />
                                    <div>
                                        <p className="text-xs text-stone-400">Residence Hall</p>
                                        <p className="font-medium">
                                            {activeOtherUser.residenceHall}
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}