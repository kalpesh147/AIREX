import requests
import sys
import json
import time
from datetime import datetime
import io
import os

class ResearchAITester:
    def __init__(self, base_url="https://research-copilot-4.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []
        self.chat_id = None

    def log_test(self, name, success, details="", error=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {error}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details,
            "error": error
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, files=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if self.token:
            headers['Authorization'] = f'Bearer {self.token}'

        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if files:
                # Remove Content-Type for file uploads
                headers.pop('Content-Type', None)
                
            if method == 'GET':
                response = requests.get(url, headers=headers)
            elif method == 'POST':
                if files:
                    response = requests.post(url, files=files, headers=headers)
                else:
                    response = requests.post(url, json=data, headers=headers)
            elif method == 'PATCH':
                response = requests.patch(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)

            success = response.status_code == expected_status
            response_data = {}
            
            try:
                response_data = response.json()
            except:
                response_data = {"raw_response": response.text}

            if success:
                self.log_test(name, True, f"Status: {response.status_code}")
                return True, response_data
            else:
                self.log_test(name, False, "", f"Expected {expected_status}, got {response.status_code}. Response: {response_data}")
                return False, response_data

        except Exception as e:
            self.log_test(name, False, "", f"Request error: {str(e)}")
            return False, {}

    def test_signup(self):
        """Test user signup"""
        test_user_data = {
            "name": f"Test User {datetime.now().strftime('%H%M%S')}",
            "email": f"test_{datetime.now().strftime('%H%M%S')}@example.com",
            "password": "TestPass123!"
        }
        
        success, response = self.run_test(
            "User Signup",
            "POST",
            "auth/signup",
            200,
            data=test_user_data
        )
        
        if success and 'token' in response:
            self.token = response['token']
            self.user_id = response['user']['id']
            return True
        return False

    def test_login(self):
        """Test user login with existing credentials"""
        login_data = {
            "email": f"test_{datetime.now().strftime('%H%M%S')}@example.com",
            "password": "TestPass123!"
        }
        
        success, response = self.run_test(
            "User Login",
            "POST", 
            "auth/login",
            200,
            data=login_data
        )
        return success

    def test_get_user_profile(self):
        """Test getting current user profile"""
        success, response = self.run_test(
            "Get User Profile",
            "GET",
            "auth/me",
            200
        )
        return success

    def test_create_chat(self):
        """Test creating a new chat"""
        chat_data = {"title": "Test Research Chat"}
        
        success, response = self.run_test(
            "Create Chat",
            "POST",
            "chats",
            200,
            data=chat_data
        )
        
        if success and 'id' in response:
            self.chat_id = response['id']
            return True
        return False

    def test_get_chats(self):
        """Test getting user chats"""
        success, response = self.run_test(
            "Get Chats",
            "GET",
            "chats",
            200
        )
        return success

    def test_send_message_research_qa(self):
        """Test sending message to Research Q&A agent"""
        if not self.chat_id:
            self.log_test("Send Message (Research Q&A)", False, "", "No chat ID available")
            return False
            
        message_data = {
            "chat_id": self.chat_id,
            "content": "What are the latest trends in machine learning?",
            "agent_type": "research_qa"
        }
        
        success, response = self.run_test(
            "Send Message (Research Q&A)",
            "POST",
            "chat/message",
            200,
            data=message_data
        )
        
        # Wait a bit for LLM response
        if success:
            time.sleep(2)
        return success

    def test_send_message_idea_agent(self):
        """Test sending message to Idea Agent"""
        if not self.chat_id:
            self.log_test("Send Message (Idea Agent)", False, "", "No chat ID available")
            return False
            
        message_data = {
            "chat_id": self.chat_id,
            "content": "What research gaps exist in natural language processing?",
            "agent_type": "idea_agent"
        }
        
        success, response = self.run_test(
            "Send Message (Idea Agent)",
            "POST",
            "chat/message",
            200,
            data=message_data
        )
        
        if success:
            time.sleep(2)
        return success

    def test_send_message_coding_agent(self):
        """Test sending message to Coding Agent"""
        if not self.chat_id:
            self.log_test("Send Message (Coding Agent)", False, "", "No chat ID available")
            return False
            
        message_data = {
            "chat_id": self.chat_id,
            "content": "Write a simple Python function to calculate cosine similarity",
            "agent_type": "coding_agent"
        }
        
        success, response = self.run_test(
            "Send Message (Coding Agent)",
            "POST",
            "chat/message",
            200,
            data=message_data
        )
        
        if success:
            time.sleep(2)
        return success

    def test_get_messages(self):
        """Test getting chat messages"""
        if not self.chat_id:
            self.log_test("Get Messages", False, "", "No chat ID available")
            return False
            
        success, response = self.run_test(
            "Get Messages",
            "GET",
            f"chats/{self.chat_id}/messages",
            200
        )
        return success

    def test_rename_chat(self):
        """Test renaming a chat"""
        if not self.chat_id:
            self.log_test("Rename Chat", False, "", "No chat ID available")
            return False
            
        update_data = {"title": "Renamed Test Chat"}
        
        success, response = self.run_test(
            "Rename Chat",
            "PATCH",
            f"chats/{self.chat_id}",
            200,
            data=update_data
        )
        return success

    def test_fetch_papers_from_arxiv(self):
        """Test fetching papers from arXiv"""
        fetch_data = {
            "domain": "machine learning",
            "count": 3
        }
        
        success, response = self.run_test(
            "Fetch Papers from arXiv",
            "POST",
            "papers/fetch",
            200,
            data=fetch_data
        )
        
        # This might take some time
        if success:
            time.sleep(3)
        return success

    def test_get_papers(self):
        """Test getting user papers"""
        success, response = self.run_test(
            "Get Papers",
            "GET",
            "papers",
            200
        )
        return success

    def test_upload_paper(self):
        """Test uploading a PDF paper (mock)"""
        # Create a simple mock PDF content
        mock_pdf_content = b"%PDF-1.4\n1 0 obj\n<<\n/Type /Catalog\n/Pages 2 0 R\n>>\nendobj\n2 0 obj\n<<\n/Type /Pages\n/Kids [3 0 R]\n/Count 1\n>>\nendobj\n3 0 obj\n<<\n/Type /Page\n/Parent 2 0 R\n/MediaBox [0 0 612 792]\n>>\nendobj\nxref\n0 4\n0000000000 65535 f \n0000000010 00000 n \n0000000079 00000 n \n0000000173 00000 n \ntrailer\n<<\n/Size 4\n/Root 1 0 R\n>>\nstartxref\n301\n%%EOF"
        
        files = {
            'file': ('test_paper.pdf', io.BytesIO(mock_pdf_content), 'application/pdf')
        }
        
        success, response = self.run_test(
            "Upload Paper (Mock PDF)",
            "POST",
            "papers/upload",
            200,
            files=files
        )
        return success

    def test_delete_chat(self):
        """Test deleting a chat"""
        if not self.chat_id:
            self.log_test("Delete Chat", False, "", "No chat ID available")
            return False
            
        success, response = self.run_test(
            "Delete Chat",
            "DELETE",
            f"chats/{self.chat_id}",
            200
        )
        return success

    def run_all_tests(self):
        """Run all tests in sequence"""
        print("🚀 Starting Research AI Backend Tests")
        print(f"📍 Testing against: {self.base_url}")
        print("=" * 60)

        # Authentication Tests
        print("\n📋 AUTHENTICATION TESTS")
        if not self.test_signup():
            print("❌ Signup failed - stopping tests")
            return self.generate_report()

        self.test_get_user_profile()

        # Chat Management Tests  
        print("\n💬 CHAT MANAGEMENT TESTS")
        self.test_create_chat()
        self.test_get_chats()
        
        # AI Agent Tests
        print("\n🤖 AI AGENT TESTS")
        self.test_send_message_research_qa()
        self.test_send_message_idea_agent() 
        self.test_send_message_coding_agent()
        self.test_get_messages()
        
        # Paper Management Tests
        print("\n📄 PAPER MANAGEMENT TESTS")
        self.test_fetch_papers_from_arxiv()
        self.test_get_papers()
        self.test_upload_paper()
        
        # Chat Operations Tests
        print("\n⚙️ CHAT OPERATIONS TESTS")
        self.test_rename_chat()
        self.test_delete_chat()

        return self.generate_report()

    def generate_report(self):
        """Generate test report"""
        print("\n" + "=" * 60)
        print("📊 TEST SUMMARY")
        print("=" * 60)
        print(f"Total Tests: {self.tests_run}")
        print(f"Passed: {self.tests_passed}")
        print(f"Failed: {self.tests_run - self.tests_passed}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%" if self.tests_run > 0 else "0%")
        
        # Show failed tests
        failed_tests = [t for t in self.test_results if not t['success']]
        if failed_tests:
            print(f"\n❌ FAILED TESTS ({len(failed_tests)}):")
            for test in failed_tests:
                print(f"   • {test['test']}: {test['error']}")
        
        return {
            "total_tests": self.tests_run,
            "passed_tests": self.tests_passed,
            "failed_tests": self.tests_run - self.tests_passed,
            "success_rate": (self.tests_passed/self.tests_run*100) if self.tests_run > 0 else 0,
            "test_details": self.test_results
        }

def main():
    tester = ResearchAITester()
    results = tester.run_all_tests()
    
    # Return appropriate exit code
    return 0 if results["failed_tests"] == 0 else 1

if __name__ == "__main__":
    sys.exit(main())