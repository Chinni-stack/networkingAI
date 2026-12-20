pipeline {
    agent any

    stages {

        stage('Checkout') {
            steps {
                echo 'Checking out Networking AI project'
                checkout scm
            }
        }

        stage('Install Dependencies') {
            steps {
                echo 'Installing Node.js dependencies'
                sh 'npm ci'
            }
        }

        stage('Test') {
            steps {
                echo 'Running application tests'
                sh 'npm test --if-present'
            }
        }

        stage('Build') {
            steps {
                echo 'Building Networking AI application'
                sh 'npm run build --if-present'
            }
        }

        stage('Complete') {
            steps {
                echo 'Networking AI CI pipeline completed!'
            }
        }
    }

    post {
        success {
            echo 'Pipeline executed successfully!'
        }

        failure {
            echo 'Pipeline execution failed. Check console logs.'
        }
    }
}
