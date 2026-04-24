package com.example.securechat.repository;

import com.example.securechat.model.Message;
import com.example.securechat.model.MessageStatus;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface MessageRepository extends JpaRepository<Message, Long> {

    @Query("""
            select m
            from Message m
            join fetch m.sender sender
            join fetch m.recipient recipient
            where ((sender.id = :currentUserId and recipient.id = :otherUserId)
                or (sender.id = :otherUserId and recipient.id = :currentUserId))
            order by m.createdAt asc
            """)
    List<Message> findConversation(
            @Param("currentUserId") Long currentUserId,
            @Param("otherUserId") Long otherUserId
    );

    @Query("""
            select m
            from Message m
            join fetch m.sender sender
            join fetch m.recipient recipient
            where recipient.id = :recipientId
              and m.status = :status
            order by m.createdAt asc
            """)
    List<Message> findByRecipientIdAndStatus(
            @Param("recipientId") Long recipientId,
            @Param("status") MessageStatus status
    );
}
