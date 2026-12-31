"""CLI utility to create an administrator account in the database."""
import getpass
import sys
from app.database import Base, engine, SessionLocal
from app.models.models import User
from app.auth import hash_password


def main():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        full_name = input("Admin Full Name: ").strip()
        email = input("Admin Email: ").strip().lower()
        password = getpass.getpass("Admin Password (min 8 chars): ")
        confirm = getpass.getpass("Confirm Password: ")

        if len(password) < 8 or password != confirm:
            print("Error: Passwords must match and be at least 8 characters.")
            sys.exit(1)

        if db.query(User).filter(User.email == email).first():
            print("Error: An account with this email already exists.")
            sys.exit(1)

        admin = User(
            full_name=full_name,
            email=email,
            hashed_password=hash_password(password),
            role="admin",
            college_name="StudySync Platform",
            department="Administration",
            course="Platform Ops",
            year_of_study="Staff",
            daily_study_hours=4.0,
            is_active=True,
        )
        db.add(admin)
        db.commit()
        print(f"Administrator '{email}' created successfully.")
    finally:
        db.close()


if __name__ == "__main__":
    main()
