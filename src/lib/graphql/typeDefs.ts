export const typeDefs = `#graphql
    enum NotificationType {
        LIKE
        COMMENT
        REPLY
        FOLLOW
        MENTION
        SHARE
        SYSTEM
    }

    enum NotificationTargetModel {
        Post
        Comment
        User
    }

    type PaginationInfo {
        page: Int!
        limit: Int!
        total: Int!
        totalPages: Int!
    }

    type User {
        id: ID!
        userName: String!
        email: String
        phoneNumber: String
        gender: Int
        bio: String
        avatar: String
        isVerified: Boolean
        twoStepVerification: Boolean
        isPrivate: Boolean!
        followersCount: Int!
        followingCount: Int!
        isFollowing: Boolean
        isOwner: Boolean
        restricted: Boolean
        createdAt: String
        posts(pagination: PaginationInput): PostsResponse!
    }

    type Post {
        id: ID!
        content: String!
        userId: ID!
        author: User
        commentsCount: Int!
        reactionsCount: Int!
        allowsComments: Boolean!
        createdAt: String
        updatedAt: String
        comments(pagination: PaginationInput): CommentsResponse!
    }

    type Comment {
        id: ID!
        content: String!
        userId: ID!
        postId: ID!
        parentId: ID
        author: User
        reactionsCount: Int!
        createdAt: String
        updatedAt: String
        replies: [Comment!]!
    }

    type Notification {
        id: ID!
        notification_id: ID!
        recipient_id: ID!
        sender_id: ID!
        sender: User
        type: NotificationType!
        target_id: ID
        target_model: NotificationTargetModel
        source_comment_id: ID
        message: String
        is_read: Boolean!
        is_seen: Boolean!
        created_at: String
        updated_at: String
    }

    type Message {
        id: ID!
        senderId: ID!
        receiverId: ID!
        sender: User
        receiver: User
        content: String!
        isRead: Boolean!
        createdAt: String
        updatedAt: String
    }

    type Conversation {
        user: User!
        lastMessage: Message!
        unreadCount: Int!
    }

    type PostsResponse {
        posts: [Post!]!
        pagination: PaginationInfo!
    }

    type CommentsResponse {
        comments: [Comment!]!
        pagination: PaginationInfo!
    }

    type NotificationsResponse {
        notifications: [Notification!]!
        unreadCount: Int!
        unseenCount: Int!
        pagination: PaginationInfo!
    }

    type MessagesResponse {
        messages: [Message!]!
        pagination: PaginationInfo!
    }

    type UnreadCountResponse {
        unreadCount: Int!
        unseenCount: Int!
    }

    type ActionResponse {
        success: Boolean!
        message: String!
    }

    type MarkAllResponse {
        success: Boolean!
        message: String!
        updatedCount: Int!
    }

    input PaginationInput {
        page: Int = 1
        limit: Int = 20
    }

    input CreatePostInput {
        content: String!
        allowsComments: Boolean = true
    }

    input UpdatePostInput {
        content: String
        allowsComments: Boolean
    }

    input CreateCommentInput {
        postId: ID!
        content: String!
        parentId: ID
    }

    input UpdateCommentInput {
        content: String!
    }

    input NotificationFilterInput {
        page: Int = 1
        limit: Int = 20
        is_read: Boolean
        is_seen: Boolean
        type: NotificationType
    }

    input SendMessageInput {
        receiverId: ID!
        content: String!
    }

    type Query {
        # Auth required: returns current authenticated user profile
        me: User!
        # Public/optional auth: returns user profile respecting privacy settings
        user(id: ID!): User
        # Auth required: searches active users by userName or email
        searchUsers(q: String!, pagination: PaginationInput): [User!]!

        # Auth required: posts from followed users and self
        homeFeed(pagination: PaginationInput): PostsResponse!
        # Public/optional auth: public posts plus allowed private posts
        exploreFeed(pagination: PaginationInput): PostsResponse!
        # Public/optional auth: user posts respecting privacy settings
        userPosts(userId: ID!, pagination: PaginationInput): PostsResponse!
        # Public/optional auth: single post respecting privacy settings
        post(id: ID!): Post

        # Public/optional auth: main comments (parentId = null) with nested replies
        postComments(postId: ID!, pagination: PaginationInput): CommentsResponse!
        # Public/optional auth: nested replies for a specific comment
        commentReplies(commentId: ID!, pagination: PaginationInput): [Comment!]!

        # Auth required: current user's notifications with unseen count
        notifications(filter: NotificationFilterInput): NotificationsResponse!
        # Auth required: unseen/unread notification count
        unreadNotificationsCount: UnreadCountResponse!

        # Auth required: direct message history with another user
        chatHistory(userId: ID!, pagination: PaginationInput): MessagesResponse!
        # Auth required: latest conversation list for current user
        conversations: [Conversation!]!
    }

    type Mutation {
        # Auth required
        createPost(input: CreatePostInput!): Post!
        updatePost(id: ID!, input: UpdatePostInput!): Post!
        deletePost(id: ID!): ActionResponse!

        # Auth required
        createComment(input: CreateCommentInput!): Comment!
        updateComment(id: ID!, input: UpdateCommentInput!): Comment!
        deleteComment(id: ID!): ActionResponse!

        # Auth required
        markNotificationSeen(id: ID!): Notification!
        markAllNotificationsSeen: MarkAllResponse!
        deleteNotification(id: ID!): ActionResponse!

        # Auth required: persists message in MongoDB and emits via Socket.io
        sendMessage(input: SendMessageInput!): Message!
    }
`;
