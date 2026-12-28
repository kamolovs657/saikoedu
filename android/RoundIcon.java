import javax.imageio.ImageIO;
import java.awt.*;
import java.awt.geom.Ellipse2D;
import java.awt.image.BufferedImage;
import java.io.File;
class RoundIcon {
    public static void main(String[] args) throws Exception {
        BufferedImage src=ImageIO.read(new File(args[0]));
        BufferedImage dst=new BufferedImage(512,512,BufferedImage.TYPE_INT_ARGB);
        Graphics2D g=dst.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING,RenderingHints.VALUE_ANTIALIAS_ON);
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION,RenderingHints.VALUE_INTERPOLATION_BICUBIC);
        g.setColor(Color.WHITE);
        g.fill(new Ellipse2D.Double(1,1,510,510));
        g.setComposite(AlphaComposite.SrcIn);
        g.drawImage(src,0,0,512,512,null);
        g.dispose();
        ImageIO.write(dst,"png",new File(args[1]));
    }
}
