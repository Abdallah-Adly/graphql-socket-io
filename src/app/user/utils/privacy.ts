import userRepository from "../repository/user.repository";
import followRepository from "../repository/follow.repository";
import { userNotExist, privateAccountForbidden } from "../errors";

export async function assertCanViewUserContent(
    targetUserId: string,
    viewerId?: string
) {
    const targetUser = await userRepository.findById(targetUserId);
    if (!targetUser) throw userNotExist;

    const isOwner = Boolean(viewerId && viewerId.toString() === targetUserId.toString());
    if (!targetUser.isPrivate || isOwner) {
        return { targetUser, isOwner, isFollowing: false };
    }

    const isFollowing = viewerId
        ? await followRepository.isFollowing(viewerId, targetUserId)
        : false;

    if (!isFollowing) {
        throw privateAccountForbidden;
    }

    return { targetUser, isOwner: false, isFollowing: true };
}

