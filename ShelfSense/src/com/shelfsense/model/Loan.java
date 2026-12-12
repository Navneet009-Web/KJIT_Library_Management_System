package com.shelfsense.model;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

/** A book issued to a student by the librarian. */
public class Loan {
    public static final int FINE_PER_DAY = 10;   // rupees per overdue day

    private final int bookId;
    private final String student;
    private final LocalDate issuedOn;
    private final LocalDate dueOn;
    private LocalDate returnedOn;

    public Loan(int bookId, String student, int days) {
        this.bookId = bookId; this.student = student;
        this.issuedOn = LocalDate.now(); this.dueOn = issuedOn.plusDays(days);
    }
    public int getBookId() { return bookId; }
    public String getStudent() { return student; }
    public LocalDate getDueOn() { return dueOn; }
    public void markReturned() { returnedOn = LocalDate.now(); }

    /** For how many days the book has been (or was) issued. */
    public long getDaysIssued() {
        return ChronoUnit.DAYS.between(issuedOn, returnedOn != null ? returnedOn : LocalDate.now());
    }
    /** Negative value means overdue. */
    public long getDaysLeft() { return ChronoUnit.DAYS.between(LocalDate.now(), dueOn); }

    /** Fine in rupees: days after the due date times the daily rate. */
    public long getFine() {
        long late = ChronoUnit.DAYS.between(dueOn, returnedOn != null ? returnedOn : LocalDate.now());
        return late > 0 ? late * FINE_PER_DAY : 0;
    }
}
