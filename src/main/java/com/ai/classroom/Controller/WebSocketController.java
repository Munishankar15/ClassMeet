package com.ai.classroom.Controller;

import com.ai.classroom.Entity.MeetingChat;
import com.ai.classroom.Entity.MeetingReaction;
import com.ai.classroom.Repository.MeetingChatRepository;
import com.ai.classroom.Repository.MeetingReactionRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

import java.time.LocalDateTime;
import java.util.Map;

@Controller
public class WebSocketController {

    @Autowired
    private SimpMessagingTemplate messagingTemplate;

    @Autowired
    private MeetingChatRepository chatRepository;

    @Autowired
    private MeetingReactionRepository reactionRepository;

    @MessageMapping("/meeting/{meetingId}/signal")
    public void handleSignal(@DestinationVariable Long meetingId, Map<String, Object> signal) {
        messagingTemplate.convertAndSend("/topic/meeting/" + meetingId + "/signal", signal);
    }

    @MessageMapping("/meeting/{meetingId}/chat")
    public void handleChat(@DestinationVariable Long meetingId, Map<String, Object> chatMsg) {
        try {
            MeetingChat chat = new MeetingChat();
            chat.setMeetingId(meetingId);
            
            // Extract details from payload
            if (chatMsg.get("userId") != null) {
                chat.setUserId(Long.valueOf(chatMsg.get("userId").toString()));
            }
            chat.setUserName((String) chatMsg.get("userName"));
            chat.setUserRole((String) chatMsg.get("userRole"));
            chat.setMessage((String) chatMsg.get("message"));
            chat.setTimestamp(LocalDateTime.now());
            
            chatRepository.save(chat);
            
            // Broadcast with timestamp
            chatMsg.put("timestamp", chat.getTimestamp().toString());
            chatMsg.put("id", chat.getId());
            messagingTemplate.convertAndSend("/topic/meeting/" + meetingId + "/chat", chatMsg);
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    @MessageMapping("/meeting/{meetingId}/reaction")
    public void handleReaction(@DestinationVariable Long meetingId, Map<String, Object> reactionMsg) {
        try {
            MeetingReaction reaction = new MeetingReaction();
            reaction.setMeetingId(meetingId);
            if (reactionMsg.get("userId") != null) {
                reaction.setUserId(Long.valueOf(reactionMsg.get("userId").toString()));
            }
            reaction.setUserName((String) reactionMsg.get("userName"));
            reaction.setReactionType((String) reactionMsg.get("reactionType"));
            reaction.setTimestamp(LocalDateTime.now());
            
            reactionRepository.save(reaction);
            
            messagingTemplate.convertAndSend("/topic/meeting/" + meetingId + "/reaction", reactionMsg);
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    @MessageMapping("/meeting/{meetingId}/state")
    public void handleState(@DestinationVariable Long meetingId, Map<String, Object> stateMsg) {
        messagingTemplate.convertAndSend("/topic/meeting/" + meetingId + "/state", stateMsg);
    }
}
