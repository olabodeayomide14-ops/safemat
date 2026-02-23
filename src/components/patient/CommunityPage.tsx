import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Send, MessageCircle, Shield, Users, Edit2, Plus,
  Heart, Star, Flower2, Sun, Moon, Cloud, Sparkles,
  ChevronDown, ChevronUp, Trash2, UserPlus, UserCheck, Bell,
} from "lucide-react";
import { containsPHI } from "@/lib/phiFilter";
import { toast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";

interface Post {
  id: string;
  user_id: string;
  content: string;
  display_name: string;
  avatar_icon: string;
  created_at: string;
}

interface Comment {
  id: string;
  post_id: string;
  user_id: string;
  content: string;
  display_name: string;
  avatar_icon: string;
  created_at: string;
}

interface CommunityNotification {
  id: string;
  user_id: string;
  actor_id: string;
  type: string;
  post_id: string | null;
  read: boolean;
  created_at: string;
}

const AVATAR_ICONS = [
  { id: "heart", icon: Heart, color: "text-pink-500" },
  { id: "star", icon: Star, color: "text-amber-500" },
  { id: "flower", icon: Flower2, color: "text-purple-500" },
  { id: "sun", icon: Sun, color: "text-orange-500" },
  { id: "moon", icon: Moon, color: "text-indigo-500" },
  { id: "cloud", icon: Cloud, color: "text-sky-500" },
  { id: "sparkles", icon: Sparkles, color: "text-emerald-500" },
];

function getAvatarIcon(iconId: string) {
  return AVATAR_ICONS.find(a => a.id === iconId) || AVATAR_ICONS[0];
}

type Tab = "feed" | "following" | "notifications";

export function CommunityPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>("feed");
  const [posts, setPosts] = useState<Post[]>([]);
  const [comments, setComments] = useState<Record<string, Comment[]>>({});
  const [newPost, setNewPost] = useState("");
  const [posting, setPosting] = useState(false);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [avatarIcon, setAvatarIcon] = useState("heart");
  const [showSetup, setShowSetup] = useState(false);
  const [nameInput, setNameInput] = useState("");
  const [selectedIcon, setSelectedIcon] = useState("heart");
  const [savingSetup, setSavingSetup] = useState(false);
  const [expandedPost, setExpandedPost] = useState<string | null>(null);
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [commentingOn, setCommentingOn] = useState<string | null>(null);
  const [showCompose, setShowCompose] = useState(false);
  const [likedPosts, setLikedPosts] = useState<Set<string>>(new Set());
  const [likeCounts, setLikeCounts] = useState<Record<string, number>>({});
  const [following, setFollowing] = useState<Set<string>>(new Set());
  const [notifications, setNotifications] = useState<CommunityNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    checkDisplayName();
    fetchPosts();
    fetchFollowing();
    fetchNotifications();

    const postChannel = supabase
      .channel("community-posts")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "community_posts" }, (payload) => {
        setPosts(prev => [payload.new as Post, ...prev]);
      })
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "community_posts" }, (payload) => {
        setPosts(prev => prev.filter(p => p.id !== (payload.old as any).id));
      })
      .subscribe();

    const commentChannel = supabase
      .channel("community-comments")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "community_comments" }, (payload) => {
        const c = payload.new as Comment;
        setComments(prev => ({
          ...prev,
          [c.post_id]: [...(prev[c.post_id] || []), c],
        }));
      })
      .subscribe();

    const notifChannel = supabase
      .channel("community-notifications")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "community_notifications" }, (payload) => {
        const n = payload.new as CommunityNotification;
        if (n.user_id === user?.id) {
          setNotifications(prev => [n, ...prev]);
          setUnreadCount(prev => prev + 1);
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(postChannel);
      supabase.removeChannel(commentChannel);
      supabase.removeChannel(notifChannel);
    };
  }, []);

  const checkDisplayName = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("profiles")
      .select("community_display_name")
      .eq("user_id", user.id)
      .maybeSingle();
    if (data?.community_display_name) {
      setDisplayName(data.community_display_name);
    }
  };

  const fetchPosts = async () => {
    const { data } = await supabase
      .from("community_posts")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);
    const postsData = (data as Post[]) || [];
    setPosts(postsData);

    if (user && postsData.length > 0) {
      const postIds = postsData.map(p => p.id);
      const { data: myLikes } = await supabase
        .from("community_likes")
        .select("post_id")
        .eq("user_id", user.id)
        .in("post_id", postIds);
      setLikedPosts(new Set((myLikes || []).map(l => l.post_id)));

      const { data: allLikes } = await supabase
        .from("community_likes")
        .select("post_id")
        .in("post_id", postIds);
      const counts: Record<string, number> = {};
      (allLikes || []).forEach(l => { counts[l.post_id] = (counts[l.post_id] || 0) + 1; });
      setLikeCounts(counts);
    }
  };

  const fetchFollowing = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("community_follows")
      .select("following_id")
      .eq("follower_id", user.id);
    setFollowing(new Set((data || []).map(f => f.following_id)));
  };

  const fetchNotifications = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("community_notifications")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(30);
    const notifs = (data as CommunityNotification[]) || [];
    setNotifications(notifs);
    setUnreadCount(notifs.filter(n => !n.read).length);
  };

  const fetchComments = async (postId: string) => {
    if (comments[postId]) return;
    const { data } = await supabase
      .from("community_comments")
      .select("*")
      .eq("post_id", postId)
      .order("created_at", { ascending: true });
    setComments(prev => ({ ...prev, [postId]: (data as Comment[]) || [] }));
  };

  const validateName = (name: string): boolean => {
    const realName = user?.user_metadata?.full_name || "";
    const nameParts = realName.toLowerCase().split(/\s+/).filter((p: string) => p.length > 2);
    const inputLower = name.toLowerCase();
    for (const part of nameParts) {
      if (inputLower.includes(part)) {
        toast({ title: "Name rejected", description: "Your display name cannot contain parts of your real name for privacy.", variant: "destructive" });
        return false;
      }
    }
    const { hasPHI, reason } = containsPHI(name);
    if (hasPHI) {
      toast({ title: "Name blocked", description: `Using ${reason}s is not allowed.`, variant: "destructive" });
      return false;
    }
    return true;
  };

  const saveSetup = async () => {
    if (!nameInput.trim() || !user) return;
    if (!validateName(nameInput.trim())) return;
    setSavingSetup(true);
    await supabase.from("profiles")
      .update({ community_display_name: nameInput.trim() } as any)
      .eq("user_id", user.id);
    setDisplayName(nameInput.trim());
    setAvatarIcon(selectedIcon);
    setShowSetup(false);
    setSavingSetup(false);
    toast({ title: "Profile updated!" });
  };

  const createPost = async () => {
    if (!newPost.trim() || !user || posting) return;
    if (!displayName) { setShowSetup(true); return; }
    const { hasPHI, reason } = containsPHI(newPost.trim());
    if (hasPHI) {
      toast({ title: "Post blocked", description: `Sharing ${reason}s is not allowed for your safety.`, variant: "destructive" });
      return;
    }
    setPosting(true);
    await supabase.from("community_posts").insert({
      user_id: user.id, content: newPost.trim(), display_name: displayName, avatar_icon: avatarIcon,
    } as any);
    setNewPost("");
    setPosting(false);
    setShowCompose(false);
  };

  const addComment = async (postId: string) => {
    const text = commentInputs[postId]?.trim();
    if (!text || !user || !displayName) return;
    const { hasPHI, reason } = containsPHI(text);
    if (hasPHI) {
      toast({ title: "Comment blocked", description: `Sharing ${reason}s is not allowed.`, variant: "destructive" });
      return;
    }
    setCommentingOn(postId);
    await supabase.from("community_comments").insert({
      post_id: postId, user_id: user.id, content: text, display_name: displayName, avatar_icon: avatarIcon,
    } as any);
    setCommentInputs(prev => ({ ...prev, [postId]: "" }));
    setCommentingOn(null);
  };

  const deletePost = async (postId: string) => {
    await supabase.from("community_posts").delete().eq("id", postId);
    setPosts(prev => prev.filter(p => p.id !== postId));
  };

  const toggleLike = async (postId: string) => {
    if (!user) return;
    const isLiked = likedPosts.has(postId);
    if (isLiked) {
      setLikedPosts(prev => { const s = new Set(prev); s.delete(postId); return s; });
      setLikeCounts(prev => ({ ...prev, [postId]: Math.max(0, (prev[postId] || 1) - 1) }));
      await supabase.from("community_likes").delete().eq("post_id", postId).eq("user_id", user.id);
    } else {
      setLikedPosts(prev => new Set(prev).add(postId));
      setLikeCounts(prev => ({ ...prev, [postId]: (prev[postId] || 0) + 1 }));
      await supabase.from("community_likes").insert({ post_id: postId, user_id: user.id });
    }
  };

  const toggleFollow = async (targetUserId: string) => {
    if (!user || targetUserId === user.id) return;
    const isFollowing = following.has(targetUserId);
    if (isFollowing) {
      setFollowing(prev => { const s = new Set(prev); s.delete(targetUserId); return s; });
      await supabase.from("community_follows").delete().eq("follower_id", user.id).eq("following_id", targetUserId);
    } else {
      setFollowing(prev => new Set(prev).add(targetUserId));
      await supabase.from("community_follows").insert({ follower_id: user.id, following_id: targetUserId });
    }
  };

  const markNotificationsRead = async () => {
    if (!user || unreadCount === 0) return;
    const unreadIds = notifications.filter(n => !n.read).map(n => n.id);
    if (unreadIds.length === 0) return;
    await supabase.from("community_notifications").update({ read: true }).in("id", unreadIds);
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    setUnreadCount(0);
  };

  const toggleComments = (postId: string) => {
    if (expandedPost === postId) { setExpandedPost(null); } else { setExpandedPost(postId); fetchComments(postId); }
  };

  const renderAvatar = (iconId: string, size = "w-9 h-9") => {
    const av = getAvatarIcon(iconId);
    const Icon = av.icon;
    return (
      <div className={`${size} rounded-full bg-secondary flex items-center justify-center shrink-0`}>
        <Icon className={`${size === "w-9 h-9" ? "h-4 w-4" : "h-3 w-3"} ${av.color}`} />
      </div>
    );
  };

  const filteredPosts = activeTab === "feed" ? posts
    : activeTab === "following" ? posts.filter(p => following.has(p.user_id) || p.user_id === user?.id)
    : [];

  const handleTabChange = (tab: Tab) => {
    setActiveTab(tab);
    if (tab === "notifications") markNotificationsRead();
  };

  return (
    <div className="patient-container patient-safe-bottom">
      {/* Header */}
      <div className="px-4 pt-4 pb-0">
        <div className="patient-container-inner py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 flex items-center justify-center">
              <Users className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h2 className="patient-heading text-foreground">Mamas Circle</h2>
              <p className="patient-caption text-muted-foreground">Share, support, connect</p>
            </div>
          </div>
          {displayName && (
            <button
              onClick={() => { setNameInput(displayName); setShowSetup(true); }}
              className="flex items-center gap-1 patient-caption text-muted-foreground font-medium hover:text-foreground transition-colors"
            >
              <Edit2 className="h-3 w-3" /> {displayName}
            </button>
          )}
        </div>

        {/* Tab Bar */}
        <div className="flex patient-container-inner">
          {([
            { id: "feed" as Tab, label: "For You" },
            { id: "following" as Tab, label: "Following" },
            { id: "notifications" as Tab, label: "Notifications", badge: unreadCount },
          ]).map(tab => (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id)}
              className={`flex-1 py-2.5 text-xs font-semibold text-center transition-colors border-b-2 relative ${
                activeTab === tab.id
                  ? "text-primary border-primary"
                  : "text-muted-foreground border-transparent hover:text-foreground"
              }`}
            >
              {tab.label}
              {tab.badge && tab.badge > 0 && (
                <span className="absolute -top-0.5 right-1/4 bg-destructive text-destructive-foreground text-[8px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                  {tab.badge > 9 ? "9+" : tab.badge}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="patient-content">
        {/* Safety Banner */}
        <div className="bg-accent/10 rounded-xl px-3 py-2.5 mb-3 flex items-center gap-2.5 border border-accent/15">
          <Shield className="h-3.5 w-3.5 text-accent shrink-0" />
          <p className="patient-caption text-foreground">
            All users are anonymous. Personal info is blocked automatically.
          </p>
        </div>

        {/* Notifications Tab */}
        {activeTab === "notifications" && (
          <div className="space-y-2">
            {notifications.length === 0 && (
              <div className="text-center py-16">
                <div className="w-12 h-12 rounded-2xl bg-secondary flex items-center justify-center mx-auto mb-3">
                  <Bell className="h-5 w-5 text-muted-foreground" />
                </div>
                <p className="text-sm font-semibold text-foreground mb-1">No notifications yet</p>
                <p className="patient-caption text-muted-foreground">Interact with the community to see updates here.</p>
              </div>
            )}
            {notifications.map(n => (
              <motion.div
                key={n.id}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                className={`bg-card rounded-xl border border-border p-3 flex items-center gap-3 ${!n.read ? "ring-1 ring-primary/20" : ""}`}
              >
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  {n.type === "like" && <Heart className="h-3.5 w-3.5 text-pink-500" />}
                  {n.type === "comment" && <MessageCircle className="h-3.5 w-3.5 text-primary" />}
                  {n.type === "follow" && <UserPlus className="h-3.5 w-3.5 text-accent" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-foreground">
                    {n.type === "like" && "Someone liked your post"}
                    {n.type === "comment" && "Someone commented on your post"}
                    {n.type === "follow" && "Someone followed you"}
                  </p>
                  <p className="patient-caption text-muted-foreground">
                    {new Date(n.created_at).toLocaleDateString([], { month: "short", day: "numeric" })} · {new Date(n.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {/* Compose Prompt */}
        {activeTab !== "notifications" && !showCompose && (
          <button
            onClick={() => { if (!displayName) { setShowSetup(true); } else { setShowCompose(true); } }}
            className="w-full bg-card rounded-2xl border border-border p-3 mb-3 flex items-center gap-3 text-left hover:shadow-sm transition-shadow"
          >
            {renderAvatar(avatarIcon)}
            <span className="text-sm text-muted-foreground flex-1">What's on your mind, mama?</span>
            <Plus className="h-4 w-4 text-primary" />
          </button>
        )}

        {/* Compose Area */}
        <AnimatePresence>
          {showCompose && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden mb-3"
            >
              <div className="bg-card rounded-2xl border border-border p-3">
                <Textarea
                  value={newPost}
                  onChange={e => setNewPost(e.target.value)}
                  placeholder="Share your thoughts, questions, or support..."
                  className="border-0 bg-transparent resize-none text-sm p-0 min-h-[80px] focus-visible:ring-0"
                  rows={3}
                  autoFocus
                />
                <div className="flex justify-between items-center mt-2">
                  <button onClick={() => setShowCompose(false)} className="text-xs text-muted-foreground hover:text-foreground transition-colors">Cancel</button>
                  <Button
                    onClick={createPost}
                    disabled={!newPost.trim() || posting}
                    size="sm"
                    className="gradient-primary text-primary-foreground rounded-full px-5 h-8 text-xs"
                  >
                    Post
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Posts Feed */}
        {activeTab !== "notifications" && (
          <div className="patient-community-grid">
            {filteredPosts.length === 0 && (
              <div className="text-center py-16">
                <div className="w-12 h-12 rounded-2xl bg-secondary flex items-center justify-center mx-auto mb-3">
                  <MessageCircle className="h-5 w-5 text-muted-foreground" />
                </div>
                <p className="text-sm font-semibold text-foreground mb-1">
                  {activeTab === "feed" ? "No posts yet" : "No posts from people you follow"}
                </p>
                <p className="patient-caption text-muted-foreground max-w-[220px] mx-auto">
                  {activeTab === "feed" ? "Be the first to share something with the community." : "Start following other mamas!"}
                </p>
              </div>
            )}

            <AnimatePresence>
              {filteredPosts.map(post => {
                const isOwn = post.user_id === user?.id;
                const postComments = comments[post.id] || [];
                const isExpanded = expandedPost === post.id;
                const isLiked = likedPosts.has(post.id);
                const likeCount = likeCounts[post.id] || 0;
                const isFollowingAuthor = following.has(post.user_id);

                return (
                  <motion.div
                    key={post.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="bg-card rounded-2xl border border-border overflow-hidden"
                  >
                    <div className="p-3.5">
                      <div className="flex items-center gap-2.5 mb-2">
                        {renderAvatar(post.avatar_icon)}
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-foreground truncate">{post.display_name}</p>
                          <p className="patient-caption text-muted-foreground">
                            {new Date(post.created_at).toLocaleDateString([], { month: "short", day: "numeric" })} · {new Date(post.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </p>
                        </div>
                        {!isOwn && (
                          <button
                            onClick={() => toggleFollow(post.user_id)}
                            className={`p-1.5 rounded-full transition-colors ${isFollowingAuthor ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground"}`}
                            title={isFollowingAuthor ? "Unfollow" : "Follow"}
                          >
                            {isFollowingAuthor ? <UserCheck className="h-3.5 w-3.5" /> : <UserPlus className="h-3.5 w-3.5" />}
                          </button>
                        )}
                        {isOwn && (
                          <button onClick={() => deletePost(post.id)} className="text-muted-foreground hover:text-destructive p-1 transition-colors">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>

                      <p className="patient-body text-foreground leading-relaxed mb-2.5">{post.content}</p>

                      <div className="flex items-center gap-4">
                        <button
                          onClick={() => toggleLike(post.id)}
                          className={`flex items-center gap-1 text-[11px] transition-colors ${isLiked ? "text-pink-500" : "text-muted-foreground hover:text-pink-500"}`}
                        >
                          <Heart className={`h-3.5 w-3.5 ${isLiked ? "fill-current" : ""}`} />
                          {likeCount > 0 && likeCount}
                        </button>

                        <button
                          onClick={() => toggleComments(post.id)}
                          className="flex items-center gap-1.5 text-[11px] text-muted-foreground hover:text-primary transition-colors"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          {postComments.length > 0 ? `${postComments.length}` : "Comment"}
                          {isExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                        </button>
                      </div>
                    </div>

                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="overflow-hidden"
                        >
                          <div className="border-t border-border px-3.5 py-2.5 surface-sunken">
                            {postComments.length === 0 && (
                              <p className="patient-caption text-muted-foreground py-2">No comments yet.</p>
                            )}
                            {postComments.map(c => (
                              <div key={c.id} className="flex gap-2 py-1.5">
                                {renderAvatar(c.avatar_icon, "w-6 h-6")}
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-baseline gap-1.5">
                                    <span className="text-[10px] font-semibold text-foreground">{c.display_name}</span>
                                    <span className="patient-caption text-muted-foreground">
                                      {new Date(c.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                                    </span>
                                  </div>
                                  <p className="text-xs text-foreground">{c.content}</p>
                                </div>
                              </div>
                            ))}

                            {displayName && (
                              <div className="flex gap-2 mt-2">
                                <Input
                                  value={commentInputs[post.id] || ""}
                                  onChange={e => setCommentInputs(prev => ({ ...prev, [post.id]: e.target.value }))}
                                  onKeyDown={e => e.key === "Enter" && addComment(post.id)}
                                  placeholder="Write a comment..."
                                  className="text-xs h-8 rounded-full bg-card"
                                />
                                <Button
                                  onClick={() => addComment(post.id)}
                                  disabled={!commentInputs[post.id]?.trim() || commentingOn === post.id}
                                  size="icon"
                                  className="h-8 w-8 rounded-full gradient-primary text-primary-foreground shrink-0"
                                >
                                  <Send className="h-3 w-3" />
                                </Button>
                              </div>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Floating Create Post Button */}
      {activeTab !== "notifications" && !showCompose && (
        <button
          onClick={() => { if (!displayName) { setShowSetup(true); } else { setShowCompose(true); } }}
          className="fixed bottom-24 right-5 w-14 h-14 rounded-full gradient-primary text-primary-foreground shadow-maternal-lg flex items-center justify-center z-40 active:scale-90 transition-transform"
          aria-label="Create Post"
        >
          <Plus className="h-6 w-6" />
        </button>
      )}

      {/* Setup Dialog */}
      <Dialog open={showSetup} onOpenChange={setShowSetup}>
        <DialogContent className="sm:max-w-sm rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-center font-display">
              {displayName ? "Edit Profile" : "Join the Community"}
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground text-center">
            Pick a nickname and avatar. <strong>Do NOT use your real name</strong> — names containing your real name will be rejected.
          </p>
          <Input
            value={nameInput}
            onChange={e => setNameInput(e.target.value)}
            placeholder="e.g. SunshineQueen, MamaBear..."
            className="text-center rounded-xl"
            onKeyDown={e => e.key === "Enter" && saveSetup()}
          />
          <div className="flex justify-center gap-2">
            {AVATAR_ICONS.map(av => {
              const Icon = av.icon;
              return (
                <button
                  key={av.id}
                  onClick={() => setSelectedIcon(av.id)}
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                    selectedIcon === av.id ? "bg-primary/15 ring-2 ring-primary" : "bg-secondary hover:bg-muted"
                  }`}
                >
                  <Icon className={`h-5 w-5 ${av.color}`} />
                </button>
              );
            })}
          </div>
          <Button
            onClick={saveSetup}
            disabled={!nameInput.trim() || savingSetup}
            className="w-full gradient-primary text-primary-foreground rounded-xl h-11"
          >
            {savingSetup ? "Saving..." : displayName ? "Update" : "Join Community"}
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
