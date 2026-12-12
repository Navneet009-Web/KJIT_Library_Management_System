package com.shelfsense.service;

import com.shelfsense.exception.InvalidInputException;
import com.shelfsense.model.User;
import java.io.IOException;
import java.nio.file.*;
import java.util.*;
import java.util.regex.*;

/** Phases 1, 2 and 4: validation (string handling), JSON storage, authentication. */
public class UserService implements UserOperations {
    private static UserService instance;
    private final Path file;
    private final List<User> users = new ArrayList<>();

    private UserService(Path file) { this.file = file; load(); }
    public static synchronized UserService get(String path) {
        if (instance == null) instance = new UserService(Paths.get(path));
        return instance;
    }

    @Override
    public void validate(String u, String p) throws InvalidInputException {
        if (u == null || p == null || u.trim().isEmpty() || p.isEmpty())
            throw new InvalidInputException("Username and password cannot be empty.");
        if (!u.trim().matches("[A-Za-z][A-Za-z0-9_]{3,14}"))
            throw new InvalidInputException("Username must be 4-15 characters, start with a letter.");
        if (p.length() < 6 || !p.matches(".*[A-Z].*") || !p.matches(".*[a-z].*") || !p.matches(".*\\d.*"))
            throw new InvalidInputException("Password needs 6+ chars with upper, lower and a digit.");
    }

    @Override
    public synchronized User register(String u, String p, String role) throws InvalidInputException {
        validate(u, p);
        for (User x : users)
            if (x.getUsername().equalsIgnoreCase(u.trim())) throw new InvalidInputException("Username already exists.");
        User n = new User(u.trim(), p, role);
        users.add(n); save();
        return n;
    }

    @Override
    public synchronized User authenticate(String u, String p) throws InvalidInputException {
        if (u == null || p == null || u.trim().isEmpty() || p.isEmpty())
            throw new InvalidInputException("Username and password cannot be empty.");
        for (User x : users)
            if (x.getUsername().equals(u.trim()) && x.checkPassword(p)) return x;
        throw new InvalidInputException("Invalid username or password.");
    }

    private void load() {
        try {
            if (!Files.exists(file)) return;
            String json = new String(Files.readAllBytes(file));
            Matcher m = Pattern.compile("\\{\\s*\"username\"\\s*:\\s*\"([^\"]*)\"\\s*,\\s*\"password\"\\s*:\\s*\"([^\"]*)\"\\s*,\\s*\"role\"\\s*:\\s*\"([^\"]*)\"").matcher(json);
            while (m.find()) users.add(new User(m.group(1), m.group(2), m.group(3)));
        } catch (IOException e) { System.err.println("Could not read users: " + e.getMessage()); }
    }

    private void save() {
        StringBuilder sb = new StringBuilder("[\n");
        for (int i = 0; i < users.size(); i++)
            sb.append(" ").append(users.get(i).toJson()).append(i < users.size() - 1 ? ",\n" : "\n");
        sb.append("]");
        try { Files.write(file, sb.toString().getBytes()); }
        catch (IOException e) { System.err.println("Could not save users: " + e.getMessage()); }
    }
}
