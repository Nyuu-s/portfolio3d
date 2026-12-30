Un projet universitaire réalisé avec un camarade : une application qui génère des images à gamme large (HDR) pour l'astrophotographie.

Notre projet consistait à créer une application capable de prendre en entrée une image de ciel de nuit et d'appliquer différents algorithmes HDR pour l'améliorer.

Nous avons utilisé Qt pour créer une interface facile à utiliser, et mis en place différents algorithmes HDR grâce à OpenCV, tels que ceux de Robertson, Debevec et Mertens.

![Poster expliquant le fonctionnement de l'application HDR](hdr.webp#half)

Nous avons également testé plusieurs méthodes pour réduire le bruit, un problème courant en astrophotographie, d'abord avec la moyenne des images, puis avec un réseau de neurones convolutionnel.

Finalement, nos résultats étaient assez satisfaisants et nous avons réussi à développer une application proposant différentes options de mappage tonal et d'algorithmes HDR pour produire une image améliorée. Voici le poster final qui explique comment nous avons réalisé l'application.

![Poster final expliquant le fonctionnement de l'application HDR](imagehdr.webp#half)
