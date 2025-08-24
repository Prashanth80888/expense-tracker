from app import app, db, User, Expense
from datetime import datetime, date
import random

def seed_database():
    with app.app_context():
        # Clear existing data
        db.drop_all()
        db.create_all()
        
        # Create test user
        user = User(email='test@example.com')
        user.set_password('password123')
        db.session.add(user)
        db.session.commit()
        
        # Sample expense data
        categories = ['Food', 'Travel', 'Shopping', 'Other']
        sample_expenses = [
            {'amount': 25.50, 'category': 'Food', 'notes': 'Lunch at restaurant'},
            {'amount': 120.00, 'category': 'Shopping', 'notes': 'New shoes'},
            {'amount': 45.75, 'category': 'Food', 'notes': 'Grocery shopping'},
            {'amount': 200.00, 'category': 'Travel', 'notes': 'Gas for road trip'},
            {'amount': 15.99, 'category': 'Other', 'notes': 'Netflix subscription'},
            {'amount': 85.30, 'category': 'Food', 'notes': 'Dinner with friends'},
            {'amount': 300.00, 'category': 'Travel', 'notes': 'Flight tickets'},
            {'amount': 67.45, 'category': 'Shopping', 'notes': 'Books and supplies'},
        ]
        
        # Add sample expenses for current month
        for expense_data in sample_expenses:
            expense = Expense(
                user_id=user.id,
                amount=expense_data['amount'],
                category=expense_data['category'],
                date=date.today(),
                notes=expense_data['notes']
            )
            db.session.add(expense)
        
        # Add some expenses for previous days this month
        for i in range(10):
            expense = Expense(
                user_id=user.id,
                amount=round(random.uniform(10, 150), 2),
                category=random.choice(categories),
                date=date(2024, datetime.now().month, random.randint(1, 28)),
                notes=f'Sample expense {i+1}'
            )
            db.session.add(expense)
        
        db.session.commit()
        print("Database seeded successfully!")
        print("Test user: test@example.com / password123")

if __name__ == '__main__':
    seed_database()
