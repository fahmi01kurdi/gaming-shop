#!/bin/bash
echo "==================================================="
echo "  Starting Full-Stack Gaming Store Platform..."
echo "==================================================="
if [ ! -d "node_modules" ]; then
  echo "Installing dependencies for the first time..."
  npm install
fi
echo "Launching server at http://localhost:3000 ..."
npm start
