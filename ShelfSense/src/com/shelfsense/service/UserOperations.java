package com.shelfsense.service;

import com.shelfsense.exception.InvalidInputException;
import com.shelfsense.model.User;

/** Phase 2: interface for user operations. */
public interface UserOperations {
    void validate(String username, String password) throws InvalidInputException;
    User register(String username, String password, String role) throws InvalidInputException;
    User authenticate(String username, String password) throws InvalidInputException;
}
