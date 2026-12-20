import messageRepository, { MessageRepository } from "../repository/message.repository";
import userRepository, { UserRepository } from "../../user/repository/user.repository";
import { cannotMessageSelf, receiverNotFound } from "../errors";

export class MessageService {
    private readonly messageRepository: MessageRepository = messageRepository;
    private readonly userRepository: UserRepository = userRepository;

    async sendMessage(senderId: string, receiverId: string, content: string) {
        if (senderId.toString() === receiverId.toString()) {
            throw cannotMessageSelf;
        }

        const receiver = await this.userRepository.findById(receiverId);
        if (!receiver) {
            throw receiverNotFound;
        }

        const created = await this.messageRepository.createMessage({
            senderId,
            receiverId,
            content,
        });

        return this.messageRepository.findActiveByIdPopulated(created._id);
    }

    async getConversationHistory(
        currentUserId: string,
        otherUserId: string,
        page: number = 1,
        limit: number = 30
    ) {
        const otherUser = await this.userRepository.findById(otherUserId);
        if (!otherUser) {
            throw receiverNotFound;
        }

        const skip = (page - 1) * limit;
        const { messages, total } = await this.messageRepository.getConversationHistory(
            currentUserId,
            otherUserId,
            skip,
            limit
        );

        return {
            messages,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
        };
    }

    async getConversations(currentUserId: string) {
        return this.messageRepository.getUserConversations(currentUserId);
    }
}

export default new MessageService();
