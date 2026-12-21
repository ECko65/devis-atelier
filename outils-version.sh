#!/bin/sh
# Usage : sh outils-version.sh 1.0.2  -> met à jour la version de l'appli (déclenche la mise à jour chez les utilisateurs)
sed -i '' "s/APP_VERSION = '.*'/APP_VERSION = '$1'/" app/version.js
sed -i '' "s/^\/\/ version .*/\/\/ version $1/" app/sw.js
