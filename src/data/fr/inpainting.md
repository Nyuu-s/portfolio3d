Un projet universitaire réalisé avec un camarade, consistant en une application de reconstruction d'images.

Notre objectif était de développer une application qui prend une image en entrée et permet de sélectionner les zones à repeindre, afin de reconstruire ou d'effacer des éléments de l'image.

Notre approche initiale consistait à calculer la moyenne des pixels environnants. Nous avons également découvert une autre méthode, appelée Fast Marching Method (FMM), qui promet des résultats nettement supérieurs tout en restant performante, mais nous n'avons pas eu le temps de l'implémenter. Pour sélectionner une zone à peindre, il suffit de cliquer sur un pixel de l'image et de changer la sensibilité (la détection de variance de couleur) avec la molette de la souris.

![](inpainting.mp4)
