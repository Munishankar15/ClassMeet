package com.ai.classroom.Request.Dto;

public class AuthRequest {
	  private String email;
	    public String getEmail() {
		return email;
	}
	  public void setEmail(String email) {
		  this.email = email;
	  }
	  public String getPassword() {
		  return password;
	  }
	  public void setPassword(String password) {
		  this.password = password;
	  }
		private String password;

    private String name;
    private String batch;
    private String year;

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getBatch() {
        return batch;
    }

    public void setBatch(String batch) {
        this.batch = batch;
    }

    public String getYear() {
        return year;
    }

    public void setYear(String year) {
        this.year = year;
    }
}
