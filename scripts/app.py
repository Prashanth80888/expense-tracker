from flask import Flask, request, jsonify
from flask_sqlalchemy import SQLAlchemy
from flask_jwt_extended import JWTManager, jwt_required, create_access_token, get_jwt_identity
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime, timedelta
import os

app = Flask(__name__)

# Configuration
app.config['JWT_SECRET_KEY'] = 'your-secret-key-change-in-production'
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///expense_tracker.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['JWT_ACCESS_TOKEN_EXPIRES'] = timedelta(hours=24)

# Initialize extensions
db = SQLAlchemy(app)
jwt = JWTManager(app)
CORS(app)

# User Model
class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(128), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    expenses = db.relationship('Expense', backref='user', lazy=True)

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

# Expense Model
class Expense(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    amount = db.Column(db.Float, nullable=False)
    category = db.Column(db.String(50), nullable=False)
    date = db.Column(db.Date, nullable=False)
    notes = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'amount': self.amount,
            'category': self.category,
            'date': self.date.isoformat(),
            'notes': self.notes,
            'created_at': self.created_at.isoformat()
        }

# Create tables
with app.app_context():
    db.create_all()

# Routes
@app.route('/api/register', methods=['POST'])
def register():
    try:
        data = request.get_json()
        email = data.get('email')
        password = data.get('password')

        if not email or not password:
            return jsonify({'error': 'Email and password are required'}), 400

        # Check if user already exists
        if User.query.filter_by(email=email).first():
            return jsonify({'error': 'User already exists'}), 400

        # Create new user
        user = User(email=email)
        user.set_password(password)
        db.session.add(user)
        db.session.commit()

        # Create access token
        access_token = create_access_token(identity=user.id)

        return jsonify({
            'message': 'User registered successfully',
            'access_token': access_token,
            'user': {'id': user.id, 'email': user.email}
        }), 201

    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/login', methods=['POST'])
def login():
    try:
        data = request.get_json()
        email = data.get('email')
        password = data.get('password')

        if not email or not password:
            return jsonify({'error': 'Email and password are required'}), 400

        # Find user
        user = User.query.filter_by(email=email).first()

        if not user or not user.check_password(password):
            return jsonify({'error': 'Invalid credentials'}), 401

        # Create access token
        access_token = create_access_token(identity=user.id)

        return jsonify({
            'message': 'Login successful',
            'access_token': access_token,
            'user': {'id': user.id, 'email': user.email}
        }), 200

    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/add-expense', methods=['POST'])
@jwt_required()
def add_expense():
    try:
        current_user_id = get_jwt_identity()
        data = request.get_json()

        amount = data.get('amount')
        category = data.get('category')
        date_str = data.get('date')
        notes = data.get('notes', '')

        if not amount or not category or not date_str:
            return jsonify({'error': 'Amount, category, and date are required'}), 400

        # Parse date
        expense_date = datetime.strptime(date_str, '%Y-%m-%d').date()

        # Create expense
        expense = Expense(
            user_id=current_user_id,
            amount=float(amount),
            category=category,
            date=expense_date,
            notes=notes
        )

        db.session.add(expense)
        db.session.commit()

        return jsonify({
            'message': 'Expense added successfully',
            'expense': expense.to_dict()
        }), 201

    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/get-expenses', methods=['GET'])
@jwt_required()
def get_expenses():
    try:
        current_user_id = get_jwt_identity()
        
        # Get query parameters
        month = request.args.get('month')
        year = request.args.get('year')

        query = Expense.query.filter_by(user_id=current_user_id)

        # Filter by month and year if provided
        if month and year:
            start_date = datetime(int(year), int(month), 1).date()
            if int(month) == 12:
                end_date = datetime(int(year) + 1, 1, 1).date()
            else:
                end_date = datetime(int(year), int(month) + 1, 1).date()
            
            query = query.filter(Expense.date >= start_date, Expense.date < end_date)

        expenses = query.order_by(Expense.date.desc()).all()

        return jsonify({
            'expenses': [expense.to_dict() for expense in expenses]
        }), 200

    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/summary', methods=['GET'])
@jwt_required()
def get_summary():
    try:
        current_user_id = get_jwt_identity()
        
        # Get current month expenses
        now = datetime.now()
        start_of_month = datetime(now.year, now.month, 1).date()
        if now.month == 12:
            start_of_next_month = datetime(now.year + 1, 1, 1).date()
        else:
            start_of_next_month = datetime(now.year, now.month + 1, 1).date()

        # Get monthly expenses
        monthly_expenses = db.session.query(Expense).filter(
            Expense.user_id == current_user_id,
            Expense.date >= start_of_month,
            Expense.date < start_of_next_month
        ).all()

        # Calculate totals
        total_expenses = sum(expense.amount for expense in monthly_expenses)
        
        # Category breakdown
        category_totals = {}
        for expense in monthly_expenses:
            if expense.category in category_totals:
                category_totals[expense.category] += expense.amount
            else:
                category_totals[expense.category] = expense.amount

        # Mock income for demo (in real app, you'd have income tracking)
        mock_income = 5000.0
        balance = mock_income - total_expenses

        return jsonify({
            'balance': balance,
            'income': mock_income,
            'expenses': total_expenses,
            'category_breakdown': category_totals,
            'month': now.strftime('%B %Y')
        }), 200

    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({'status': 'healthy', 'message': 'Flask API is running'}), 200

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
