package com.shelfsense.model;

/** Phase 1: User entity with constructors and methods. */
public class User {
    private String username;
    private String password;
    private String role;

    public User() {}
    public User(String username, String password) { this(username, password, "MCA Student"); }
    public User(String username, String password, String role) {
        this.username = username; this.password = password; this.role = role;
    }
    public String getUsername() { return username; }
    public String getPassword() { return password; }
    public String getRole() { return role; }
    public boolean checkPassword(String p) { return password != null && password.equals(p); }

    public String toJson() {
        return "{\"username\":\"" + username + "\",\"password\":\"" + password + "\",\"role\":\"" + role + "\"}";
    }
}
