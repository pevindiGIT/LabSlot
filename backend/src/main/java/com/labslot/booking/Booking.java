package com.labslot.booking;

import java.time.Instant;
import java.util.UUID;

import com.labslot.resource.Resource;
import com.labslot.user.User;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

/** Occupies the half-open interval [startTime, endTime). */
@Entity
@Table(name = "bookings")
public class Booking {

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	private UUID id;

	@Column(nullable = false, unique = true, updatable = false, length = 30)
	private String reference;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "user_id", nullable = false, updatable = false)
	private User user;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "resource_id", nullable = false, updatable = false)
	private Resource resource;

	@Column(name = "start_time", nullable = false, updatable = false)
	private Instant startTime;

	@Column(name = "end_time", nullable = false, updatable = false)
	private Instant endTime;

	@Column(nullable = false, updatable = false, length = 500)
	private String purpose;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 20)
	private BookingStatus status = BookingStatus.PENDING;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "reviewed_by")
	private User reviewedBy;

	@Column(name = "reviewed_at")
	private Instant reviewedAt;

	@Column(name = "rejection_reason", length = 500)
	private String rejectionReason;

	@CreationTimestamp
	@Column(name = "created_at", nullable = false, updatable = false)
	private Instant createdAt;

	@UpdateTimestamp
	@Column(name = "updated_at", nullable = false)
	private Instant updatedAt;

	protected Booking() {
	}

	public Booking(String reference, User user, Resource resource, Instant startTime, Instant endTime,
			String purpose) {
		this.reference = reference;
		this.user = user;
		this.resource = resource;
		this.startTime = startTime;
		this.endTime = endTime;
		this.purpose = purpose;
	}

	// The service checks that each transition is allowed.

	void approve(User admin, Instant at) {
		review(BookingStatus.APPROVED, admin, at);
	}

	void reject(User admin, Instant at, String reason) {
		review(BookingStatus.REJECTED, admin, at);
		this.rejectionReason = reason;
	}

	void cancel() {
		this.status = BookingStatus.CANCELLED;
	}

	void complete() {
		this.status = BookingStatus.COMPLETED;
	}

	private void review(BookingStatus outcome, User admin, Instant at) {
		this.status = outcome;
		this.reviewedBy = admin;
		this.reviewedAt = at;
	}

	public UUID getId() {
		return id;
	}

	public String getReference() {
		return reference;
	}

	public User getUser() {
		return user;
	}

	public Resource getResource() {
		return resource;
	}

	public Instant getStartTime() {
		return startTime;
	}

	public Instant getEndTime() {
		return endTime;
	}

	public String getPurpose() {
		return purpose;
	}

	public BookingStatus getStatus() {
		return status;
	}

	public User getReviewedBy() {
		return reviewedBy;
	}

	public Instant getReviewedAt() {
		return reviewedAt;
	}

	public String getRejectionReason() {
		return rejectionReason;
	}

	public Instant getCreatedAt() {
		return createdAt;
	}

	public Instant getUpdatedAt() {
		return updatedAt;
	}
}
