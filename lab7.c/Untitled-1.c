#include<stdio.h>

int matrix_power(int a[N][N],int n)
{
    int i,j,k;
    int b[N][N];
    for(i=0;i<N;i++)
    {
        for(j=0;j<N;j++)
        {
            b[i][j]=a[i][j];
        }
    }
    for(k=1;k<n;k++)
    {
        for(i=0;i<N;i++)
        {
            for(j=0;j<N;j++)
            {
                a[i][j]=0;
                for(int l=0;l<N;l++)
                {
                    a[i][j]+=b[i][l]*b[l][j];
                }
            }
        }
    }
    return 0;
}
int main()
{
    int a[N][N],n,i,j;
    printf("Enter the size of the matrix: ");
    scanf("%d",&N);
    
    for(i=0;i<N;i++)
    {
        for(j=0;j<N;j++)
        {
            printf("Enter the elements of the matrix(row %d, col %d): ",i+1,j+1);
            scanf("%d",&a[i][j]);
        }
    }
    printf("Enter the power to which the matrix is to be raised: ");
    scanf("%d",&n);
    matrix_power(a,n);
    printf("The result of raising the matrix to the power %d is:\n",n);
    for(i=0;i<N;i++)
    {
        for(j=0;j<N;j++)
        {
            printf("%d ",a[i][j]);
        }
        printf("\n");
    }
    return 0;
}