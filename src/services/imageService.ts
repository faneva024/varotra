// Charge une image (texte data URL), la réduit et la renvoie en JPEG (texte)
export function reduireDepuisSource(source: string, tailleMax: number, qualite: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onerror = () => reject(new Error("Ce fichier n'est pas une image valide"));
    img.onload = () => {
      let largeur = img.width;
      let hauteur = img.height;
      if (largeur >= hauteur && largeur > tailleMax) {
        hauteur = Math.round((hauteur * tailleMax) / largeur);
        largeur = tailleMax;
      } else if (hauteur > largeur && hauteur > tailleMax) {
        largeur = Math.round((largeur * tailleMax) / hauteur);
        hauteur = tailleMax;
      }
      const canvas = document.createElement('canvas');
      canvas.width = largeur;
      canvas.height = hauteur;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas indisponible'));
        return;
      }
      // Fond blanc (le JPEG ne gère pas la transparence)
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, largeur, hauteur);
      ctx.drawImage(img, 0, 0, largeur, hauteur);
      resolve(canvas.toDataURL('image/jpeg', qualite));
    };
    img.src = source;
  });
}

// Lit un fichier choisi par l'utilisateur, puis le réduit
export function reduireImage(fichier: File, tailleMax: number, qualite: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const lecteur = new FileReader();
    lecteur.onerror = () => reject(new Error('Lecture du fichier impossible'));
    lecteur.onload = () => {
      reduireDepuisSource(lecteur.result as string, tailleMax, qualite).then(resolve).catch(reject);
    };
    lecteur.readAsDataURL(fichier);
  });
}