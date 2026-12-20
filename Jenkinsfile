pipeline {
    agent any

    stages {
        stage('Checkout') {
            steps {
                echo 'Checking out Networking AI'
                checkout scm
            }
        }

        stage('Install Dependencies') {
            steps {
                bat 'npm ci'
            }
        }

        stage('Validate JavaScript') {
            steps {
                bat 'node --check server.js'
                bat 'node --check db.js'
                bat 'node --check scripts/migrate.js'
            }
        }

        stage('Complete') {
            steps {
                echo 'Networking AI CI Pipeline Completed!'
            }
        }
    }

    post {
        success {
            echo 'Pipeline executed successfully!'
        }
        failure {
            echo 'Pipeline failed. Check console output.'
        }
    }
}
