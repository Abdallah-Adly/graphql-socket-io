# DB Design 

## User

- id
- userName
- email
- password
- phoneNumber
- gender
- provider
- isDeleted
- createdAt
- updatedAt


## Post 

- id
- content
- userId
- createdAt
- updatedAt
- isDeleted
- commentsCounts
- reactionsCounts
- allowsComments Boolean



## Comment/Reply

- id
- content 
- userId
- postId
- parentId
- reactionsCounts
- createdAt
- updatedAt
- isDeleted

## Reaction

- id
- userId
- refId [postId , commentId]
- onModel ["Post","Comment"]
- type ENUM('Like','Love','Care','Angry')
- createdAt
- updatedAt


## Notification

- notification_id
- recipient_id (ref: User)
- sender_id (ref: User)
- type ENUM('LIKE', 'COMMENT', 'REPLY', 'FOLLOW', 'MENTION', 'SHARE', 'SYSTEM')
- target_id (ObjectId, nullable)
- target_model ENUM('Post', 'Comment', 'User', null)
- message (optional)
- is_read Boolean
- is_deleted Boolean
- created_at
- updated_at
