// 📄 File: routes/APP7/chatRoomMember.js

import { Router } from "express";

import chatRoomMember from "../../models/APP7/chatRoomMember.js";

import { programDatabaseMiddleware } from "../../middleware/programDatabaseMiddleware.js";

import { sendSuccess, sendError, createNotifyEvent } from "../../core/response.js";

import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP7;

const router = Router();
/**
 * 📋 LIST MEMBERS
 * GET /chat-room-member/room/:room_id
 */
router.get("/chat-room-member/room/:room_id", programDatabaseMiddleware, async (req, res) => {
  const room_id = Number(req.params.room_id);

  try {
    const data = await chatRoomMember.listByRoom(
      DEFAULT_DB,
      room_id,
      req.program, // ✅ Program Code
    );

    return sendSuccess(res, {
      code: "CHAT_ROOM_MEMBER_LIST",
      message: "Room members retrieved",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "CHAT_ROOM_MEMBER_LIST_FAILED",
      message: err.message,
    });
  }
});

/**
 * 👥 LIST ROOM MEMBERS
 * GET /chat-room-member/member-list/:room_id
 */
router.get("/chat-room-member/member-list/:room_id", programDatabaseMiddleware, async (req, res) => {
  const room_id = Number(req.params.room_id);

  try {
    const data = await chatRoomMember.listRoomMembers(
      DEFAULT_DB,
      room_id,
      req.program, // ✅ Program Code
    );

    return sendSuccess(res, {
      code: "CHAT_ROOM_MEMBER_LIST",
      message: "Room members retrieved",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "CHAT_ROOM_MEMBER_LIST_FAILED",
      message: err.message,
    });
  }
});
/**
 * 📋 USER ROOMS
 * GET /chat-room-member/user/:user_id
 */
router.get("/chat-room-member/user/:user_id", programDatabaseMiddleware, async (req, res) => {
  const user_id = Number(req.params.user_id);

  try {
    const data = await chatRoomMember.listByUser(DEFAULT_DB, user_id, req.program);

    return sendSuccess(res, {
      code: "CHAT_USER_ROOMS",
      message: "User rooms retrieved",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "CHAT_USER_ROOMS_FAILED",
      message: err.message,
    });
  }
});

/**
 * 🔍 CHECK MEMBER
 * GET /chat-room-member/check/:room_id/:user_id
 */
router.get("/chat-room-member/check/:room_id/:user_id", programDatabaseMiddleware, async (req, res) => {
  const room_id = Number(req.params.room_id);
  const user_id = Number(req.params.user_id);

  try {
    const data = await chatRoomMember.isMember(DEFAULT_DB, room_id, user_id, req.program);

    return sendSuccess(res, {
      code: "CHAT_MEMBER_CHECK",
      message: "Member check completed",
      data: {
        isMember: data,
      },
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "CHAT_MEMBER_CHECK_FAILED",
      message: err.message,
    });
  }
});

/**
 * ➕ JOIN ROOM
 * POST /chat-room-member
 */
router.post("/chat-room-member", programDatabaseMiddleware, async (req, res) => {
  const { room_id, user_id, member_role, membership_status, member_data } = req.body;

  if (!room_id || !user_id) {
    return sendError(res, {
      status: 400,
      code: "INVALID_INPUT",
      message: "room_id and user_id required",
    });
  }

  try {
    const existing = (await chatRoomMember.listByRoom(DEFAULT_DB, room_id, req.program)).find(
      (m) => m.user_id === Number(user_id),
    );

    if (existing) {
      return sendError(res, {
        status: 409,
        code: "CHAT_MEMBER_ALREADY_EXISTS",
        message: "User already exists in room",
      });
    }

    const id = await chatRoomMember.joinRoom(
      DEFAULT_DB,
      {
        room_id,
        user_id,
        member_role,
        membership_status,
        member_data,
      },
      req.program,
    );

    return sendSuccess(res, {
      code: "CHAT_MEMBER_JOINED",
      message: "User joined room",
      data: {
        member_id: id,
      },
      events: [
        createNotifyEvent({
          type: "success",
          code: "CHAT_MEMBER_JOINED",
          message: `User ${user_id} joined room ${room_id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "CHAT_MEMBER_JOIN_FAILED",
      message: err.message,
    });
  }
});

/**
 * ✏️ UPDATE MEMBER
 * PUT /chat-room-member/:id
 */
router.put("/chat-room-member/:id", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);

  const { member_role, membership_status, member_data } = req.body;

  try {
    await chatRoomMember.update(DEFAULT_DB, id, {
      member_role,
      membership_status,
      member_data,
    });

    return sendSuccess(res, {
      code: "CHAT_MEMBER_UPDATED",
      message: "Member updated",

      events: [
        createNotifyEvent({
          type: "success",
          code: "CHAT_MEMBER_UPDATED",
          message: `Member updated id=${id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "CHAT_MEMBER_UPDATE_FAILED",
      message: err.message,
    });
  }
});

/**
 * ❌ LEAVE ROOM
 * DELETE /chat-room-member/leave/:room_id/:user_id
 */
router.delete("/chat-room-member/leave/:room_id/:user_id", programDatabaseMiddleware, async (req, res) => {
  const room_id = Number(req.params.room_id);
  const user_id = Number(req.params.user_id);

  try {
    await chatRoomMember.leaveRoom(DEFAULT_DB, room_id, user_id);

    return sendSuccess(res, {
      code: "CHAT_MEMBER_LEFT",
      message: "User left room",

      events: [
        createNotifyEvent({
          type: "error",
          code: "CHAT_MEMBER_LEFT",
          message: `User ${user_id} left room ${room_id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "CHAT_MEMBER_LEAVE_FAILED",
      message: err.message,
    });
  }
});

/* =====================================
 * CLEAR MEMBER SIGNAL
 * PUT /chat-room-member/clearMemberSignal/:room_id/:user_id
 * ===================================== */
router.put("/chat-room-member/clearMemberSignal/:room_id/:user_id", programDatabaseMiddleware, async (req, res) => {
  const room_id = Number(req.params.room_id);
  const user_id = Number(req.params.user_id);
  const last_message_id = Number(req.body.last_message_id || 0) || null;
  console.log("clearMemberSignal", { room_id, user_id, last_message_id });
  try {
    const ok = await chatRoomMember.clearMemberSignal(DEFAULT_DB, room_id, user_id, last_message_id);

    return sendSuccess(res, {
      code: "CHAT_MEMBER_SIGNAL_CLEARED",
      message: "Member signal cleared",
      data: {
        success: ok,
        room_id,
        user_id,
        last_message_id,
      },

      events: [
        createNotifyEvent({
          type: "success",
          code: "CHAT_MEMBER_SIGNAL_CLEARED",
          message: `clearMemberSignal room=${room_id} user=${user_id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "CHAT_MEMBER_SIGNAL_CLEAR_FAILED",
      message: err.message,
    });
  }
});

/**
 * ❌ DELETE
 * DELETE /chat-room-member/:id
 */
router.delete("/chat-room-member/:id", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);

  try {
    await chatRoomMember.delete(DEFAULT_DB, id);

    return sendSuccess(res, {
      code: "CHAT_MEMBER_DELETED",
      message: "Member deleted",
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "CHAT_MEMBER_DELETE_FAILED",
      message: err.message,
    });
  }
});

/**
 * ✅ APPROVE MEMBER
 * PUT /chat-room-member/:id/approve
 */
router.put("/chat-room-member/:id/approve", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);

  try {
    await chatRoomMember.approveMember(DEFAULT_DB, id);

    return sendSuccess(res, {
      code: "CHAT_MEMBER_APPROVED",
      message: "Member approved",

      events: [
        createNotifyEvent({
          type: "success",
          code: "CHAT_MEMBER_APPROVED",
          message: `Member approved id=${id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "CHAT_MEMBER_APPROVE_FAILED",
      message: err.message,
    });
  }
});

/**
 * 📋 LIST PENDING MEMBERS
 * GET /chat-room-member/pending/:room_id
 */
router.get("/chat-room-member/pending/:room_id", programDatabaseMiddleware, async (req, res) => {
  const room_id = Number(req.params.room_id);

  try {
    const data = await chatRoomMember.listPendingMembers(DEFAULT_DB, room_id);

    return sendSuccess(res, {
      code: "CHAT_PENDING_MEMBERS",
      message: "Pending members retrieved",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "CHAT_PENDING_MEMBERS_FAILED",
      message: err.message,
    });
  }
});

/**
 * ✅ UPDATE MEMBERSHIP STATUS
 * PUT /chat-room-member/status/:id
 */
router.put("/chat-room-member/status/:id", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);

  const { membership_status } = req.body;

  const allowedStatuses = ["waiting", "approved", "rejected", "blocked"];

  if (!allowedStatuses.includes(membership_status)) {
    return sendError(res, {
      status: 400,
      code: "INVALID_MEMBERSHIP_STATUS",
      message: "Invalid membership status",
    });
  }

  try {
    await chatRoomMember.updateMembershipStatus(DEFAULT_DB, id, membership_status);

    return sendSuccess(res, {
      code: "CHAT_MEMBER_STATUS_UPDATED",
      message: "Membership status updated successfully",
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "CHAT_MEMBER_STATUS_UPDATE_FAILED",
      message: err.message,
    });
  }
});

export default router;
